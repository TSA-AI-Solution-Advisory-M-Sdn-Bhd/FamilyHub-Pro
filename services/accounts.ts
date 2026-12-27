import { callServer } from './server';
import { AppUser } from './session';
import { Text } from './i18n';

const PROBLEMS: Record<string, Text> = {
  'taken': 'Someone already signs in with this name. Choose another one.',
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
  const { error } = await callServer('/api/users', method, body);
  return error ? PROBLEMS[error] ?? UNREACHABLE : null;
};

export interface AccountDraft {
  name: string;
  password: string;
  role: AppUser['role'];
}

export const addAccount = (draft: AccountDraft) => send('POST', draft);
export const updateAccount = (id: string, { name, role, password }: AccountDraft) => send('PATCH', { id, name, role, password });
export const removeAccount = (id: string) => send('DELETE', { id });
export const createFirstAdmin = (setupCode: string, draft: Omit<AccountDraft, 'role'>) => send('POST', { ...draft, setupCode });

/** Null when the list cannot be loaded */
export const listAccounts = async (): Promise<AppUser[] | null> =>
  (await callServer<{ accounts: AppUser[] }>('/api/users')).data?.accounts ?? null;

/** True while nobody can sign in yet */
export const needsSetup = async () => (await callServer<{ setup: boolean }>('/api/session')).data?.setup === true;
