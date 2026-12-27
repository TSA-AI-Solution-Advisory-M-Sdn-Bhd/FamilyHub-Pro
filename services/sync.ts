import { callServer, getToken, hasDatabase, toCamelCase, toSnakeCase } from './server';
import { loadLocal, saveLocal } from './storage';

// --- Sending ---
// Writes go through a queue in localStorage, so changes made offline reach
// the database once the connection is back instead of being lost.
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

/** Which state of each table this device has. The server raises the number with every change. */
const versions: Record<string, number> = {};
let writes = 0;

const drain = async () => {
  for (let op = readQueue()[0]; op; op = readQueue()[0]) {
    const { key, ...change } = op;
    const { data, error } = await callServer<{ before: number; after: number }>('/api/data', 'POST', change);
    // Only a change that the database can never accept is given up. Everything else is tried again later.
    if (error && error !== 'refused') return;
    if (error) console.error(`The database refused a change (${op.kind} in ${op.table})`);
    // With nothing new from others in between, there is no need to load the table again
    if (data && versions[op.table] === data.before) versions[op.table] = data.after;
    saveLocal(STORAGE_KEY, readQueue().filter(queued => queued.key !== key));
  }
};

let draining: Promise<void> | null = null;

export const hasUnsentWrites = () => readQueue().length > 0;

/** Sends queued writes in order. Resolves to true when nothing is left waiting. */
export const flushOutbox = async (): Promise<boolean> => {
  if (!getToken()) return false;
  draining ??= drain().finally(() => { draining = null; });
  await draining;
  return !hasUnsentWrites();
};

export const queueWrite = (table: string, kind: Kind, id: string, item?: unknown) => {
  if (!hasDatabase) return;
  writes++;
  const op: Operation = { key: `${Date.now()}-${Math.random()}`, table, kind, id, row: item && toSnakeCase(item) };
  saveLocal(STORAGE_KEY, [...readQueue(), op]);
  void flushOutbox();
};

// --- Loading ---
const CHECK_EVERY = 15_000;
// A free database has a limited number of hours a month, so an app that nobody touches stops asking
const PAUSE_AFTER = 10 * 60_000;

const receivers = new Map<string, (rows: any[]) => void>();

const load = async () => {
  // Send offline changes first; until they are through, local data is newer
  if (!(await flushOutbox())) return;
  const writesBefore = writes;
  const { data } = await callServer<{ tables: { name: string; version: number; rows: any[] }[] }>(
    `/api/data?versions=${encodeURIComponent(JSON.stringify(versions))}`,
  );
  if (!data) return;
  if (writes !== writesBefore) { // Something was changed here meanwhile, so this answer is out of date
    again = true;
    return;
  }
  data.tables.forEach(({ name, version, rows }) => {
    const receive = receivers.get(name);
    if (!receive) return;
    versions[name] = version;
    receive(toCamelCase(rows));
  });
};

let running = false;
let again = false;
const sync = async () => {
  if (running) { again = true; return; }
  running = true;
  try {
    do {
      again = false;
      await load();
    } while (again);
  } finally {
    running = false;
  }
};

/** Hands over the rows of a table now and after every change by someone else. Returns a function that stops it. */
export const receiveTable = (table: string, receive: (rows: any[]) => void) => {
  if (!hasDatabase) return () => {};
  delete versions[table];
  receivers.set(table, receive);
  setTimeout(sync); // Once for all tables that start together
  return () => { receivers.delete(table); };
};

if (hasDatabase) {
  let lastUsed = Date.now();
  const isPaused = () => Date.now() - lastUsed > PAUSE_AFTER;
  const wake = () => {
    const wasPaused = isPaused();
    lastUsed = Date.now();
    if (wasPaused) void sync();
  };
  window.addEventListener('pointerdown', wake);
  window.addEventListener('keydown', wake);
  window.addEventListener('online', () => void sync());
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return;
    lastUsed = Date.now();
    void sync();
  });
  setInterval(() => { if (document.visibilityState === 'visible' && !isPaused()) void sync(); }, CHECK_EVERY);
}
