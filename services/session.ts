import { useSyncExternalStore } from 'react';
import { TOKEN_KEY, callServer, getToken, hasDatabase, whenSignedOut } from './server';
import { flushOutbox, hasUnsentWrites } from './sync';
import { loadLocal, saveLocal } from './storage';
import { Text, t } from './i18n';

// Signing in is only possible with a database. Without one, the app runs on
// this device alone and has nobody to tell apart.
export interface AppUser {
  id: string;
  name: string; // Also what the person signs in with
  role: 'admin' | 'member';
}

const USER_KEY = 'fh_user'; // Kept here so the app also opens offline
const OWNER_KEY = 'fh_owner'; // Whose copy of the family's data is on this device
const FAMILY_KEYS = ['fh_properties', 'fh_reminders', 'fh_bills', 'fh_subscriptions', 'fh_inventory', 'fh_contacts', 'fh_meetings', 'fh_profile', 'fh_currentPropertyId', 'fh_outbox'];
const PRIVATE_KEYS = ['fh_tax', 'fh_income'];

/** Income and tax stay on this device, apart for each person who signs in */
export const privateKey = (key: string, user: AppUser | null) => (user ? `${key}:${user.id}` : key);

let user: AppUser | null = hasDatabase ? loadLocal<AppUser | null>(USER_KEY, null) : null;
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

const PROBLEMS: Record<string, Text> = {
  'wrong-password': 'The name or password is wrong.',
  'too-many': 'Too many attempts. Wait a few minutes, then try again.',
};

/** Returns what went wrong, or null */
export const signIn = async (name: string, password: string): Promise<Text | null> => {
  const { data, error } = await callServer<{ token: string; user: AppUser }>('/api/session', 'POST', { name, password });
  if (!data) return PROBLEMS[error!] ?? 'The sign-in service cannot be reached. Check your connection and try again.';
  prepareDevice(data.user.id);
  saveLocal(TOKEN_KEY, data.token);
  setUser(data.user);
  return null;
};

const leave = () => {
  removeFamilyData();
  window.localStorage.removeItem(TOKEN_KEY);
  setUser(null);
  window.location.hash = '';
  window.location.reload(); // Nothing of the last person stays in memory
};

/** Signing out should not take long, also with a bad connection */
const briefly = (work: () => Promise<unknown>) =>
  navigator.onLine ? Promise.race([work(), new Promise(resolve => setTimeout(resolve, 4000))]) : Promise.resolve();

export const signOut = async () => {
  await briefly(flushOutbox);
  if (hasUnsentWrites() && !window.confirm(t('Some changes have not reached the database yet and will be lost. Sign out anyway?'))) return;
  await briefly(() => callServer('/api/session', 'DELETE'));
  leave();
};

/** Notices a new name or role, and an account that was removed */
const checkUser = async () => {
  if (!user) return;
  if (!getToken()) return setUser(null);
  const { data } = await callServer<{ user: AppUser }>('/api/session');
  if (data && user) setUser(data.user);
};

if (hasDatabase) {
  whenSignedOut(error => {
    if (error === 'removed') return leave();
    // The sign-in ran out or the password changed. The data stays for when the same person signs in again.
    window.localStorage.removeItem(TOKEN_KEY);
    setUser(null);
  });
  window.addEventListener('online', () => void checkUser());
  void checkUser();
}
