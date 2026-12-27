// The family's data, for everyone who is signed in.
//
//   GET   the tables that changed. ?versions={"bills":3} says what the device has already.
//   POST  one change: { table, kind, id, row }, where kind is insert, update, upsert or delete
//
// A profile holds someone's income, so everybody only gets to see and change their own.

import { SHARED_TABLES } from './_schema.js';
import { Refusal, readBody, requireUser, serve, sql, transaction } from './_server.js';

const rowsOf = (table, where = '') =>
  `when '${table}' then (select coalesce(jsonb_agg(to_jsonb(t) - 'added' order by t.added desc), '[]') from ${table} t ${where})`;

// One query, so that the rows always belong to the version next to them
const CHANGED = `
  select v.name, v.version::int as version,
    case v.name ${SHARED_TABLES.map(table => rowsOf(table)).join(' ')} ${rowsOf('profiles', 'where t.id = $2')} end as rows
  from table_versions v
  where v.version <> coalesce(($1::jsonb ->> v.name)::bigint, -1)`;

const load = async (request, user) => {
  const versions = new URL(request.url, 'http://localhost').searchParams.get('versions') ?? '{}';
  try { JSON.parse(versions); } catch { throw new Refusal(400, 'failed'); }
  return { tables: await sql(CHANGED, versions, user.id) };
};

const statementFor = ({ table, kind, id, row }) => {
  if (kind === 'delete') return [`delete from ${table} where id = $1`, id];
  if (!row || typeof row !== 'object' || row.id !== id) throw new Refusal(400, 'refused');
  const names = Object.keys(row);
  if (!names.every(name => /^[a-z_]+$/.test(name))) throw new Refusal(400, 'refused');
  const columns = names.map(name => `"${name}"`).join(', ');
  const values = `from jsonb_populate_record(null::${table}, $1::jsonb) r`;
  const changes = names.filter(name => name !== 'id');
  const insert = `insert into ${table} (${columns}) select ${columns} ${values}`;
  if (kind === 'insert') return [insert, JSON.stringify(row)];
  if (kind === 'upsert') {
    const set = changes.map(name => `"${name}" = excluded."${name}"`).join(', ');
    return [`${insert} on conflict (id) do ${set ? `update set ${set}` : 'nothing'}`, JSON.stringify(row)];
  }
  if (kind === 'update' && changes.length) {
    return [`update ${table} t set ${changes.map(name => `"${name}" = r."${name}"`).join(', ')} ${values} where t.id = r.id`, JSON.stringify(row)];
  }
  throw new Refusal(400, 'refused');
};

const save = async (user, change) => {
  const isOwnProfile = change.table === 'profiles' && change.id === user.id;
  if (typeof change.id !== 'string' || !(SHARED_TABLES.includes(change.table) || isOwnProfile)) throw new Refusal(403, 'refused');
  const version = 'select version::int as version from table_versions where name = $1';
  const [[before], , [after]] = await transaction([
    [`${version} for update`, change.table], // Makes other changes to this table wait
    statementFor(change),
    [version, change.table],
  ]).catch(error => {
    // Values that do not fit will not fit later either. After anything else, the app tries again.
    if (!/^(22|23|42)/.test(error.code ?? '')) throw error;
    console.error('Change refused:', error.message);
    throw new Refusal(409, 'refused');
  });
  return { before: before.version, after: after.version };
};

export default serve(async request => {
  if (request.method !== 'GET' && request.method !== 'POST') throw new Refusal(405, 'failed');
  const user = await requireUser(request);
  return request.method === 'GET' ? load(request, user) : save(user, await readBody(request, 4_500_000));
});
