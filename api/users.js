// Accounts for signing in.
//
//   GET     all accounts
//   POST    with a setup code: creates the tables and the first admin. Otherwise adds an account.
//   PATCH   changes the name, role or password of an account. The name is also what the person signs in with.
//   DELETE  removes an account
//
// Everything except the first POST is for signed-in admins only.

import { timingSafeEqual } from 'node:crypto';
import { MAX_NAME, MIN_PASSWORD, tidyName } from '../services/signInName.js';
import { hashPassword } from './_passwords.js';
import { createTables } from './_schema.js';
import { Refusal, digest, readBody, requireUser, serve, sessionOf, sql, transaction } from './_server.js';

const requireAdmin = async request => {
  const caller = await requireUser(request);
  if (caller.role !== 'admin') throw new Refusal(403, 'not-admin');
  return caller;
};

const checkName = value => {
  const name = typeof value === 'string' ? tidyName(value) : '';
  if (!name || name.length > MAX_NAME) throw new Refusal(400, 'bad-name');
  return name;
};
const checkRole = role => { if (role !== 'admin' && role !== 'member') throw new Refusal(400, 'failed'); };
const checkPassword = password => {
  if (typeof password !== 'string' || password.length < MIN_PASSWORD) throw new Refusal(400, 'weak-password');
};
const refuseTakenName = error => { throw error.code === '23505' ? new Refusal(409, 'taken') : error; };

const createAccount = async ({ name, password, role }) => {
  name = checkName(name);
  checkRole(role);
  checkPassword(password);
  await sql(
    'insert into app_users (name, sign_in_name, password, role) values ($1, $2, $3, $4)',
    name, name.toLowerCase(), await hashPassword(password), role,
  ).catch(refuseTakenName);
};

const createFirstAdmin = async ({ setupCode, name, password }) => {
  const expected = process.env.SETUP_CODE?.trim() ?? '';
  if (expected.length < 16) throw new Refusal(503, 'not-configured'); // Too easy to guess
  const given = typeof setupCode === 'string' ? setupCode.trim() : '';
  if (!timingSafeEqual(Buffer.from(digest(given)), Buffer.from(digest(expected)))) throw new Refusal(403, 'wrong-code');
  checkName(name);
  checkPassword(password);
  await createTables();
  if ((await sql('select 1 from app_users limit 1')).length > 0) throw new Refusal(409, 'setup-done');
  await createAccount({ name, password, role: 'admin' });
};

const updateAccount = async (request, caller, { id, name, role, password }) => {
  name = checkName(name);
  checkRole(role);
  // Whoever is using this page stays an admin, so there is always one
  if (id === caller.id && role !== 'admin') throw new Refusal(400, 'own-account');
  if (password) checkPassword(password);
  const [changed] = await transaction([
    ['update app_users set name = $2, sign_in_name = $3, role = $4 where id = $1::uuid returning id', id, name, name.toLowerCase(), role],
    ...(password ? [
      ['update app_users set password = $2 where id = $1::uuid', id, await hashPassword(password)],
      // Everywhere else, the person has to sign in again
      ['delete from sessions where user_id = $1::uuid and token_hash <> $2', id, sessionOf(request)],
    ] : []),
  ]).catch(refuseTakenName);
  if (!changed.length) throw new Refusal(404, 'failed');
};

const removeAccount = async (caller, { id }) => {
  if (id === caller.id) throw new Refusal(400, 'own-account');
  await transaction([
    ['delete from app_users where id = $1::uuid', id],
    ['delete from profiles where id = $1', id], // Nobody else could see it
  ]);
};

export default serve(async request => {
  if (request.method === 'GET') {
    await requireAdmin(request);
    return { accounts: await sql('select id, name, role from app_users order by created_at') };
  }
  const body = await readBody(request);
  if (request.method === 'POST' && 'setupCode' in body) await createFirstAdmin(body);
  else {
    const caller = await requireAdmin(request);
    if (request.method === 'POST') await createAccount(body);
    else if (request.method === 'PATCH') await updateAccount(request, caller, body);
    else if (request.method === 'DELETE') await removeAccount(caller, body);
    else throw new Refusal(405, 'failed');
  }
  return { ok: true };
});
