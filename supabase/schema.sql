-- FamilyHub Pro database. Run it in the SQL editor of your Supabase project.
-- It is safe to run again: it keeps your data and adds what is missing.

create table if not exists properties (
  id text primary key, name text not null, address text, image_url text
);
create table if not exists reminders (
  id text primary key, title text not null, date text, time text, type text,
  person text, completed boolean default false, property_id text, repeat text
);
create table if not exists inventory (
  id text primary key, name text not null, category text, quantity numeric,
  location text, property_id text, is_private boolean default false,
  expiry_date text, image_url text
);
create table if not exists bills (
  id text primary key, category text, type text, title text, amount numeric,
  currency text, due_date text, is_paid boolean default false, property_id text, image_url text
);
create table if not exists subscriptions (
  id text primary key, category text, service_name text, cost numeric,
  currency text, cycle text, renewal_date text, icon text
);
create table if not exists contacts (
  id text primary key, name text not null, email text, avatar text,
  last_message text, online boolean, role text
);
create table if not exists profiles (
  id text primary key, name text, monthly_income numeric,
  monthly_expense_target numeric, language text
);
create table if not exists meeting_entries (
  id text primary key, year integer not null, kind text not null, topic text, text text,
  note text, person text, date text, time text, amount numeric, status text
);

-- Who may sign in. Supabase Auth keeps the passwords. Only api/users.js writes here.
create table if not exists app_users (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null, -- Also what the person signs in with
  role text not null default 'member' check (role in ('admin', 'member')),
  created_at timestamptz not null default now()
);
create unique index if not exists app_users_name on app_users (lower(name));

-- Being signed in is not enough, because a Supabase project can accept sign-ups from
-- anyone. Only people listed in app_users get in, and removing them works at once.
create or replace function public.is_family_member() returns boolean
  language sql stable security definer set search_path = ''
  as 'select exists (select 1 from public.app_users where id = auth.uid())';
revoke all on function public.is_family_member() from public, anon;
grant execute on function public.is_family_member() to authenticated;

do $$
declare
  shared text[] := array['properties', 'reminders', 'inventory', 'bills', 'subscriptions', 'contacts', 'meeting_entries'];
  name text;
begin
  foreach name in array shared || array['profiles', 'app_users'] loop
    execute format('alter table public.%I enable row level security', name);
    execute format('revoke all on public.%I from anon, authenticated', name);
    execute format('grant all on public.%I to service_role', name);
    execute format('drop policy if exists family on public.%I', name);
  end loop;

  -- The whole family shares these.
  foreach name in array shared loop
    execute format('grant select, insert, update, delete on public.%I to authenticated', name);
    execute format('create policy family on public.%I for all to authenticated
      using ((select public.is_family_member())) with check ((select public.is_family_member()))', name);
    -- Live updates between open devices.
    if not exists (select 1 from pg_publication_tables
                   where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = name) then
      execute format('alter publication supabase_realtime add table public.%I', name);
    end if;
  end loop;
end $$;

-- A profile holds someone's income, so only its owner can see it.
grant select, insert, update, delete on profiles to authenticated;
create policy family on profiles for all to authenticated
  using (id = (select auth.uid())::text and (select public.is_family_member()))
  with check (id = (select auth.uid())::text and (select public.is_family_member()));

grant select on app_users to authenticated;
create policy family on app_users for select to authenticated using ((select public.is_family_member()));

-- The first home. The app expects one with the id 1.
insert into properties (id, name) select '1', 'My home' where not exists (select 1 from properties);
