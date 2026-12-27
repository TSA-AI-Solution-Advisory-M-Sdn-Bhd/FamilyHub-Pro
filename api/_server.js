// Shared by the functions in this folder. Vercel makes no function of a file whose name starts with an underscore.

import { createHash } from 'node:crypto';

/** Something the visitor did wrong or may not do. The code tells the app what to say. */
export class Refusal extends Error {
  constructor(status, code) {
    super(code);
    this.status = status;
  }
}

// Neon answers SQL over HTTP, so this needs no database driver:
// https://github.com/neondatabase/neon/tree/main/proxy#sql-over-http
const ask = async body => {
  const address = process.env.DATABASE_URL;
  if (!address) throw new Refusal(503, 'not-configured');
  const response = await fetch(`https://${new URL(address).hostname}/sql`, {
    method: 'POST',
    headers: { 'Neon-Connection-String': address, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(20_000),
  });
  const answer = await response.json();
  if (!response.ok) throw Object.assign(new Error(answer.message), { code: answer.code });
  return answer;
};

/** Values go into $1, $2 and so on, never into the text of the query */
export const sql = async (query, ...params) => (await ask({ query, params })).rows;

/** Runs all queries or none. Each one is [query, ...values]. */
export const transaction = async queries =>
  (await ask({ queries: queries.map(([query, ...params]) => ({ query, params })) })).results.map(result => result.rows);

export const isMissingTable = error => error.code === '42P01';

export const digest = text => createHash('sha256').update(text).digest('hex');

const tokenOf = request => /^Bearer (.+)$/.exec(request.headers.authorization ?? '')?.[1];
/** What the database keeps of a sign-in, so that reading the database does not let anyone sign in */
export const sessionOf = request => digest(tokenOf(request) ?? '');
export const hasToken = request => !!tokenOf(request);

export const requireUser = async request => {
  if (!hasToken(request)) throw new Refusal(401, 'signed-out');
  const [found] = await sql(
    `select s.user_id, u.id, u.name, u.role from sessions s left join app_users u on u.id = s.user_id
     where s.token_hash = $1 and s.expires_at > now()`,
    sessionOf(request),
  ).catch(error => { throw isMissingTable(error) ? new Refusal(401, 'signed-out') : error; });
  if (!found) throw new Refusal(401, 'signed-out');
  if (!found.id) throw new Refusal(401, 'removed'); // The app then clears the family's data from the device
  return { id: found.id, name: found.name, role: found.role };
};

export const readBody = async (request, limit = 10_000) => {
  let body = request.body; // Vercel has read it already
  if (body === undefined) {
    const parts = [];
    let size = 0;
    for await (const part of request) {
      parts.push(part);
      size += part.length;
      if (size > limit) throw new Refusal(413, 'refused');
    }
    try { body = JSON.parse(Buffer.concat(parts).toString() || '{}'); } catch { throw new Refusal(400, 'failed'); }
  }
  if (!body || typeof body !== 'object') throw new Refusal(400, 'failed');
  return body;
};

/** Turns a function that returns an object into one that answers a request */
export const serve = answer => async (request, response) => {
  let result;
  try {
    result = await answer(request);
  } catch (error) {
    if (!(error instanceof Refusal)) console.error(`${request.method} failed:`, error);
    response.statusCode = error instanceof Refusal ? error.status : 500;
    result = { error: error instanceof Refusal ? error.message : 'failed' };
  }
  response.setHeader('Content-Type', 'application/json; charset=utf-8');
  response.setHeader('Cache-Control', 'no-store');
  // In parts, because Vercel limits an answer in one piece to 4.5 MB, and photos add up
  const bytes = Buffer.from(JSON.stringify(result));
  for (let start = 0; start < bytes.length; start += 500_000) response.write(bytes.subarray(start, start + 500_000));
  response.end();
};
