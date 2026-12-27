// Signing in and out. Like the other functions here, it runs at /api/session in
// `npm run dev` and `npm run preview` (vite.config.ts), and on Vercel.
//
//   GET     who is signed in, or { setup: true } while there is no account yet
//   POST    signs in with a name and password, and returns a token for the other requests
//   DELETE  signs out

import { randomBytes } from 'node:crypto';
import { tidyName } from '../services/signInName.js';
import { isPassword } from './_passwords.js';
import { Refusal, digest, hasToken, isMissingTable, readBody, requireUser, serve, sessionOf, sql, transaction } from './_server.js';

const STAY = "now() + interval '90 days'"; // Counts from the last time the app was opened

const isNew = async () => {
  try {
    return (await sql('select 1 from app_users limit 1')).length === 0;
  } catch (error) {
    if (isMissingTable(error)) return true;
    throw error;
  }
};

/** The visitor's address, or their network for IPv6. Vercel sets the header itself, so it cannot be faked there. */
const addressOf = request => {
  const address = request.headers['x-real-ip'] ?? request.socket?.remoteAddress ?? '';
  return digest(address.includes(':') ? address.split(':').slice(0, 4).join(':') : address);
};

const signIn = async request => {
  const { name, password } = await readBody(request);
  if (typeof name !== 'string' || typeof password !== 'string') throw new Refusal(400, 'wrong-password');
  const signInName = tidyName(name).toLowerCase();
  const [address, person] = [addressOf(request), digest(signInName)];

  // Counted before the password is checked, so that many attempts at once do not slip through
  const [, , [tries]] = await transaction([
    ["delete from sign_in_attempts where at < now() - interval '15 minutes'"],
    ['insert into sign_in_attempts (address, person) values ($1, $2)', address, person],
    ['select count(*) filter (where address = $1)::int as here, count(*) filter (where person = $2)::int as anywhere from sign_in_attempts', address, person],
  ]).catch(error => { throw isMissingTable(error) ? new Refusal(400, 'wrong-password') : error; });
  if (tries.here > 20 || tries.anywhere > 60) throw new Refusal(429, 'too-many');

  const [found] = await sql('select id, name, role, password from app_users where sign_in_name = $1', signInName);
  if (!(await isPassword(password, found?.password)) || !found) throw new Refusal(400, 'wrong-password');

  const token = randomBytes(32).toString('base64url');
  await transaction([
    ['delete from sign_in_attempts where address = $1 and person = $2', address, person],
    ['delete from sessions where expires_at < now()'],
    [`insert into sessions (token_hash, user_id, expires_at) values ($1, $2::uuid, ${STAY})`, digest(token), found.id],
  ]);
  return { token, user: { id: found.id, name: found.name, role: found.role } };
};

export default serve(async request => {
  if (request.method === 'POST') return signIn(request);
  if (request.method === 'DELETE') {
    if (hasToken(request)) await sql('delete from sessions where token_hash = $1', sessionOf(request));
    return { ok: true };
  }
  if (request.method !== 'GET') throw new Refusal(405, 'failed');
  if (!hasToken(request)) return { setup: await isNew() };
  const user = await requireUser(request);
  await sql(`update sessions set expires_at = ${STAY} where token_hash = $1 and expires_at < ${STAY} - interval '1 day'`, sessionOf(request));
  return { user };
});
