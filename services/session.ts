import { useSyncExternalStore } from 'react';
import { AUTH_KEY, supabase, toCamelCase } from './supabaseClient';
import { flushOutbox, hasUnsentWrites } from './outbox';
import { loadLocal, saveLocal } from './storage';
import { Text, t } from './i18n';
import { emailOf } from './signInName.js';

// Signing in is only possible with a database. Without one, the app runs on
// this device alone and has nobody to tell apart.
export interface AppUser {
  id: string;
  name: string; // Also what the person signs in with
  role: 'admin' | 'member';
}

/** The sign-in was renewed, so waiting changes can be sent */
export const SESSION_RENEWED_EVENT = 'familyhub:session-renewed';

const USER_KEY = 'fh_user'; // Kept here so the app also opens offline
const OWNER_KEY = 'fh_owner'; // Whose copy of the family's data is on this device
const FAMILY_KEYS = ['fh_properties', 'fh_reminders', 'fh_bills', 'fh_subscriptions', 'fh_inventory', 'fh_contacts', 'fh_meetings', 'fh_profile', 'fh_currentPropertyId', 'fh_outbox'];
const PRIVATE_KEYS = ['fh_tax', 'fh_income'];

/** Income and tax stay on this device, apart for each person who signs in */
export const privateKey = (key: string, user: AppUser | null) => (user ? `${key}:${user.id}` : key);

let user: AppUser | null = supabase ? loadLocal<AppUser | null>(USER_KEY, null) : null;
const listeners = new Set<() => void>();
const setUser = (next: AppUser | null) => {
  user = next;
  if (next) saveLocal(USER_KEY, next);
  else window.localStorage.removeItem(USER_KEY);
  listeners.forEach(listener => listener());
};
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
};
export const useUser = () => useSyncExternalStore(subscribe, () => user);

const removeFamilyData = () => [...FAMILY_KEYS, OWNER_KEY].forEach(key => window.localStorage.removeItem(key));

const prepareDevice = (id: string) => {
  const owner = loadLocal<string | null>(OWNER_KEY, null);
  if (owner === id) return; // Also keeps changes that were not sent before the sign-in ran out
  removeFamilyData();
  saveLocal(OWNER_KEY, id);
  if (owner) return;
  // What was written here before there was a sign-in goes to the first person who signs in
  PRIVATE_KEYS.forEach(key => {
    const written = window.localStorage.getItem(key);
    if (written === null) return;
    window.localStorage.setItem(`${key}:${id}`, written);
    window.localStorage.removeItem(key);
  });
};

const findUser = (id: string) => supabase!.from('app_users').select('id, name, role').eq('id', id).maybeSingle();

/** Returns what went wrong, or null */
export const signIn = async (name: string, password: string): Promise<Text | null> => {
  const { data, error } = await supabase!.auth.signInWithPassword({ email: await emailOf(name), password });
  if (error) {
    if (error.status === 429) return 'Too many attempts. Wait a few minutes, then try again.';
    return error.status === 400 ? 'The name or password is wrong.' : 'The sign-in service cannot be reached. Check your connection and try again.';
  }
  const { data: found, error: failure } = await findUser(data.user.id);
  if (!found) {
    await supabase!.auth.signOut({ scope: 'local' });
    return failure ? 'The sign-in service cannot be reached. Check your connection and try again.' : 'The name or password is wrong.';
  }
  prepareDevice(found.id);
  setUser(toCamelCase(found));
  return null;
};

const leave = () => {
  removeFamilyData();
  setUser(null);
  window.location.hash = '';
  window.location.reload(); // Nothing of the last person stays in memory
};

/** Supabase retries for half a minute when it is out of reach. Signing out should not take that long. */
const briefly = (work: () => Promise<unknown>) =>
  navigator.onLine ? Promise.race([work(), new Promise(resolve => setTimeout(resolve, 4000))]) : Promise.resolve();

export const signOut = async () => {
  await briefly(flushOutbox);
  if (hasUnsentWrites() && !window.confirm(t('Some changes have not reached the database yet and will be lost. Sign out anyway?'))) return;
  await briefly(() => supabase!.auth.signOut({ scope: 'local' }));
  window.localStorage.removeItem(AUTH_KEY);
  leave();
};

/** Notices a new name or role, and an account that was removed */
const checkUser = async () => {
  if (!user) return;
  const { data: { session }, error } = await supabase!.auth.getSession();
  if (!session) {
    if (!error) setUser(null); // With an error, the server was only out of reach
    return;
  }
  const { data: found, error: failure } = await findUser(session.user.id);
  if (failure) return;
  if (found) setUser(toCamelCase(found));
  else {
    await supabase!.auth.signOut({ scope: 'local' });
    leave();
  }
};

if (supabase) {
  supabase.auth.onAuthStateChange(event => {
    // Supabase must not be called from in here, so both wait until it is done
    if (event === 'SIGNED_OUT') setTimeout(() => user && setUser(null));
    if (event === 'TOKEN_REFRESHED') setTimeout(() => { window.dispatchEvent(new Event(SESSION_RENEWED_EVENT)); void checkUser(); });
  });
  window.addEventListener('online', () => void checkUser());
  void checkUser();
}
