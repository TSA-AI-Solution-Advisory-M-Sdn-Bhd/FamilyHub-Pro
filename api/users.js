// Accounts for signing in. Creating them needs the Supabase service role key,
// which must never reach a browser, so this runs on the server: /api/users in
// `npm run dev` and `npm run preview` (vite.config.ts), and as a serverless
// function on Vercel.
//
//   GET     { setup: true } while there is no account yet
//   POST    with a setup code: creates the first admin. Otherwise adds an account.
//   PATCH   changes the name, role or password of an account
//   DELETE  removes an account
//
// Everything except GET and the first POST is for signed-in admins only.

import { createHash, timingSafeEqual } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import { MIN_PASSWORD, emailOf, isUserId } from '../services/userId.js';

class Refusal extends Error {
  constructor(status, code) {
    super(code);
    this.status = status;
  }
}

const connect = () => {
  const { env } = process;
  const url = env.SUPABASE_URL || env.NEXT_PUBLIC_SUPABASE_URL || env.VITE_SUPABASE_URL;
  const key = env.SUPABASE_SERVICE_ROLE_KEY || env.SUPABASE_SECRET_KEY;
  if (!url || !key) throw new Refusal(503, 'not-configured');
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
};

/** The answer of a query, or an exception */
const ask = async query => {
  const { data, error, count } = await query;
  if (error) throw error;
  return data ?? count;
};

const readBody = async request => {
  if (request.body !== undefined) return request.body; // Vercel has read it already
  let text = '';
  for await (const chunk of request) {
    text += chunk;
    if (text.length > 10_000) throw new Refusal(413, 'failed');
  }
  try { return JSON.parse(text || '{}'); } catch { throw new Refusal(400, 'failed'); }
};

const hasNoAccounts = async db => (await ask(db.from('app_users').select('id', { count: 'exact' }).limit(1))).length === 0;

const requireAdmin = async (db, request) => {
  const token = /^Bearer (.+)$/.exec(request.headers.authorization ?? '')?.[1];
  const { data } = token ? await db.auth.getUser(token) : {};
  if (!data?.user) throw new Refusal(401, 'signed-out');
  const caller = await ask(db.from('app_users').select('id, role').eq('id', data.user.id).maybeSingle());
  if (caller?.role !== 'admin') throw new Refusal(403, 'not-admin');
  return caller;
};

const clean = value => (typeof value === 'string' ? value.trim() : '');
const digest = text => createHash('sha256').update(text).digest();

const checkName = name => { if (!name || name.length > 60) throw new Refusal(400, 'bad-name'); };
const checkRole = role => { if (role !== 'admin' && role !== 'member') throw new Refusal(400, 'failed'); };
const checkPassword = password => {
  if (typeof password !== 'string' || password.length < MIN_PASSWORD) throw new Refusal(400, 'weak-password');
};
const refuseAuthError = error => {
  if (error.code === 'email_exists') throw new Refusal(409, 'taken');
  if (error.code === 'weak_password' || error.code === 'validation_failed') throw new Refusal(400, 'weak-password');
  throw error;
};

const createAccount = async (db, { userId, name, password, role }) => {
  [userId, name] = [clean(userId), clean(name)];
  if (!isUserId(userId)) throw new Refusal(400, 'bad-user-id');
  checkName(name);
  checkRole(role);
  checkPassword(password);
  const { data, error } = await db.auth.admin.createUser({ email: emailOf(userId), password, email_confirm: true });
  if (error) refuseAuthError(error);
  try {
    await ask(db.from('app_users').insert({ id: data.user.id, user_id: userId, name, role }));
  } catch (failure) {
    await db.auth.admin.deleteUser(data.user.id); // Otherwise the user ID stays taken
    throw failure;
  }
};

const createFirstAdmin = async (db, body) => {
  if (!(await hasNoAccounts(db))) throw new Refusal(409, 'setup-done');
  if (!process.env.SETUP_CODE) throw new Refusal(503, 'not-configured');
  if (!timingSafeEqual(digest(clean(body.setupCode)), digest(process.env.SETUP_CODE.trim()))) throw new Refusal(403, 'wrong-code');
  await createAccount(db, { ...body, role: 'admin' });
};

const updateAccount = async (db, caller, { id, name, role, password }) => {
  name = clean(name);
  checkName(name);
  checkRole(role);
  // Whoever is using this page stays an admin, so there is always one
  if (id === caller.id && role !== 'admin') throw new Refusal(400, 'own-account');
  if (password) {
    checkPassword(password);
    const { error } = await db.auth.admin.updateUserById(id, { password });
    if (error) refuseAuthError(error);
  }
  await ask(db.from('app_users').update({ name, role }).eq('id', id));
};

const deleteAccount = async (db, caller, { id }) => {
  if (id === caller.id) throw new Refusal(400, 'own-account');
  await ask(db.from('app_users').delete().eq('id', id)); // Ends access at once
  const { error } = await db.auth.admin.deleteUser(id);
  if (error) throw error;
};

const answer = async request => {
  const db = connect();
  if (request.method === 'GET') return { setup: await hasNoAccounts(db) };

  const body = await readBody(request);
  if (!body || typeof body !== 'object') throw new Refusal(400, 'failed');
  if (request.method === 'POST' && 'setupCode' in body) await createFirstAdmin(db, body);
  else {
    const caller = await requireAdmin(db, request);
    if (request.method === 'POST') await createAccount(db, body);
    else if (request.method === 'PATCH') await updateAccount(db, caller, body);
    else if (request.method === 'DELETE') await deleteAccount(db, caller, body);
    else throw new Refusal(405, 'failed');
  }
  return { ok: true };
};

export default async function handler(request, response) {
  response.setHeader('Content-Type', 'application/json; charset=utf-8');
  response.setHeader('Cache-Control', 'no-store');
  try {
    response.end(JSON.stringify(await answer(request)));
  } catch (error) {
    if (!(error instanceof Refusal)) console.error('Accounts:', error);
    response.statusCode = error instanceof Refusal ? error.status : 500;
    response.end(JSON.stringify({ error: error instanceof Refusal ? error.message : 'failed' }));
  }
}
