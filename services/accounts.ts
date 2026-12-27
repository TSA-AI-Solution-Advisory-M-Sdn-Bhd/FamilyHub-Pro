import { supabase, toCamelCase } from './supabaseClient';
import { AppUser } from './session';
import { Text } from './i18n';

const PROBLEMS: Record<string, Text> = {
  'taken': 'This user ID is already in use.',
  'bad-user-id': 'Use 3 to 32 letters or numbers for the user ID. Dots, dashes and underscores can go in between.',
  'bad-name': 'Enter a name of up to 60 characters.',
  'weak-password': 'Use a password with at least 8 characters.',
  'wrong-code': 'The setup code is wrong.',
  'setup-done': 'The first account exists already. Sign in with it.',
  'own-account': 'You cannot remove your own account or its admin role.',
  'not-admin': 'Only an admin can change accounts.',
  'signed-out': 'Your sign-in has run out. Sign in again.',
  'not-configured': 'The server has no access to the accounts yet. See "Sign-in and sync" in the README.',
};
const UNREACHABLE: Text = 'The accounts cannot be reached. Check your connection and try again.';

/** Sends a change to api/users.js. Returns what went wrong, or null. */
const send = async (method: string, body: object): Promise<Text | null> => {
  try {
    const { data: { session } } = await supabase!.auth.getSession();
    const response = await fetch('/api/users', {
      method,
      headers: { 'Content-Type': 'application/json', ...(session && { Authorization: `Bearer ${session.access_token}` }) },
      body: JSON.stringify(body),
    });
    if (response.ok) return null;
    return PROBLEMS[(await response.json()).error] ?? UNREACHABLE;
  } catch (error) {
    console.error('Accounts:', error);
    return UNREACHABLE;
  }
};

export interface AccountDraft {
  userId: string;
  name: string;
  password: string;
  role: AppUser['role'];
}

export const addAccount = (draft: AccountDraft) => send('POST', draft);
export const updateAccount = (id: string, { name, role, password }: AccountDraft) => send('PATCH', { id, name, role, password });
export const removeAccount = (id: string) => send('DELETE', { id });
export const createFirstAdmin = (setupCode: string, draft: Omit<AccountDraft, 'role'>) => send('POST', { ...draft, setupCode });

/** Null when the list cannot be loaded */
export const listAccounts = async (): Promise<AppUser[] | null> => {
  const { data, error } = await supabase!.from('app_users').select('id, user_id, name, role').order('created_at');
  return error ? null : toCamelCase(data);
};

/** True while nobody can sign in yet */
export const needsSetup = async (): Promise<boolean> => {
  try {
    const response = await fetch('/api/users');
    return response.ok && (await response.json()).setup === true;
  } catch {
    return false;
  }
};
