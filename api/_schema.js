// The tables. Creating the first account sets them up, and it is safe to do that again: it keeps what is there.

import { transaction } from './_server.js';

/** The whole family shares these */
export const SHARED_TABLES = ['properties', 'reminders', 'inventory', 'bills', 'subscriptions', 'contacts', 'meeting_entries'];
const SYNCED_TABLES = [...SHARED_TABLES, 'profiles'];

// "added" keeps lists in order, with the newest first
const COLUMNS = {
  properties: 'name text not null, address text, image_url text',
  reminders: `title text not null, date text, time text, type text, person text, completed boolean default false,
    property_id text, repeat text`,
  inventory: `name text not null, category text, quantity numeric, location text, property_id text,
    is_private boolean default false, expiry_date text, image_url text`,
  bills: `category text, type text, title text, amount numeric, currency text, due_date text,
    is_paid boolean default false, property_id text, image_url text`,
  subscriptions: 'category text, service_name text, cost numeric, currency text, cycle text, renewal_date text, icon text',
  contacts: 'name text not null, email text, avatar text, last_message text, online boolean, role text',
  meeting_entries: `year integer not null, kind text not null, topic text, text text, note text, person text, date text,
    time text, amount numeric, status text`,
  profiles: 'name text, monthly_income numeric, monthly_expense_target numeric, language text',
};

const STATEMENTS = [
  ...SYNCED_TABLES.map(table =>
    `create table if not exists ${table} (id text primary key, ${COLUMNS[table]}, added bigint generated always as identity)`),

  // Who may sign in. "sign_in_name" is the name in small letters, and "password" is a salted hash.
  `create table if not exists app_users (
    id uuid primary key default gen_random_uuid(),
    name text not null,
    sign_in_name text not null unique,
    password text not null,
    role text not null check (role in ('admin', 'member')),
    created_at timestamptz not null default now()
  )`,
  // No reference to app_users: a device with a removed account has to learn that it was removed
  `create table if not exists sessions (
    token_hash text primary key, user_id uuid not null, expires_at timestamptz not null
  )`,
  'create index if not exists sessions_user_id on sessions (user_id)',
  `create table if not exists sign_in_attempts (
    address text not null, person text not null, at timestamptz not null default now()
  )`,

  // Counts the changes to each table, so that a device only loads what is new
  'create table if not exists table_versions (name text primary key, version bigint not null default 0)',
  `insert into table_versions (name) values ${SYNCED_TABLES.map(table => `('${table}')`).join(', ')} on conflict do nothing`,
  `create or replace function count_change() returns trigger language plpgsql set search_path = public as $$
    begin
      update table_versions set version = version + 1 where name = tg_table_name;
      return null;
    end $$`,
  ...SYNCED_TABLES.map(table =>
    `create or replace trigger count_change after insert or update or delete on ${table}
     for each statement execute function count_change()`),

  // Only the functions in api/ use these tables. This keeps out other ways in, such as Neon's Data API.
  ...[...SYNCED_TABLES, 'app_users', 'sessions', 'sign_in_attempts', 'table_versions'].map(table =>
    `alter table ${table} enable row level security`),

  // The first home. The app expects one with the id 1.
  "insert into properties (id, name) select '1', 'My home' where not exists (select 1 from properties)",
];

export const createTables = () => transaction(STATEMENTS.map(statement => [statement]));
