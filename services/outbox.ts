import { supabase, toSnakeCase } from './supabaseClient';
import { loadLocal, saveLocal } from './storage';

// Writes go through a queue in localStorage, so changes made offline reach
// Supabase once the connection is back instead of being lost.
type Kind = 'insert' | 'update' | 'upsert' | 'delete';
interface Operation {
  key: string;
  table: string;
  kind: Kind;
  id: string;
  row?: any;
}

const STORAGE_KEY = 'fh_outbox';
const readQueue = () => loadLocal<Operation[]>(STORAGE_KEY, []);

const run = ({ table, kind, id, row }: Operation) => {
  const query = supabase!.from(table);
  switch (kind) {
    case 'insert': return query.insert(row);
    case 'update': return query.update(row).eq('id', id);
    case 'upsert': return query.upsert(row);
    case 'delete': return query.delete().eq('id', id);
  }
};

const drain = async () => {
  for (let op = readQueue()[0]; op; op = readQueue()[0]) {
    const { error, status } = await run(op);
    // 0 = the request never got through, 401 = the sign-in has run out, 502+ = server unavailable: retry later
    if (error && (status === 0 || status === 401 || status >= 502)) return;
    if (error) console.error(`Supabase ${op.kind} error (${op.table}):`, error);
    const done = op.key;
    saveLocal(STORAGE_KEY, readQueue().filter(queued => queued.key !== done));
  }
};

let draining: Promise<void> | null = null;

export const hasUnsentWrites = () => readQueue().length > 0;

/** Sends queued writes in order. Resolves to true when nothing is left waiting and the database can be read. */
export const flushOutbox = async (): Promise<boolean> => {
  // Without a sign-in the database shows nothing, which must not replace what is saved here
  if (!(await supabase!.auth.getSession()).data.session) return false;
  draining ??= drain().finally(() => { draining = null; });
  await draining;
  return !hasUnsentWrites();
};

export const queueWrite = (table: string, kind: Kind, id: string, item?: unknown) => {
  if (!supabase) return;
  const op: Operation = { key: `${Date.now()}-${Math.random()}`, table, kind, id, row: item && toSnakeCase(item) };
  saveLocal(STORAGE_KEY, [...readQueue(), op]);
  void flushOutbox();
};
