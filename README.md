# FamilyHub Pro

FamilyHub Pro keeps a household's calendar, bills, subscriptions and belongings in one place, for one
home or several. It runs in the browser on phones and desktops, installs like an app, and keeps working
offline. It is free and open source, with no paid plans.

![Home page with today's reminders and unpaid bills](docs/screenshots/home.jpg)

- **No account needed.** Data stays in your browser unless you connect your own database.
- **Works offline.** After your first visit, every page opens without a connection.
- **Optional AI.** Bring your own Gemini or OpenAI key to scan bills and ask questions.

[Features](#features) | [Quick start](#quick-start) | [Configuration](#configuration) |
[Deploy](#deploy) | [Privacy](#privacy) | [Known limitations](#known-limitations)

## Features

All names and amounts in the screenshots are made up.

### Home

The first screen shows the number of unpaid family bills and today's reminders for the selected home.
Switch homes from the menu at the top. The calendar, inventory and family bills follow your choice.

The round button in the corner opens the personal assistant. Type, speak or send a photo, and it adds a
bill or reminder for you. This needs an AI key.

### Calendar

![Calendar page with a month view and a list of reminders](docs/screenshots/calendar.jpg)

- Tap a day to add a reminder with a time, category and family member.
- Categories have their own colours, so medical visits and tutoring stand out.
- Tick a reminder when it is done.

### Bills

![Bills page with a monthly chart, pending bills and history](docs/screenshots/bills.jpg)

- Keep family and personal bills apart.
- Add a bill by hand, with an optional photo of the receipt and a calendar reminder on its due date.
- **Scan Bill** reads the type, amount, currency and due date from a photo, for you to check before
  saving. This needs an AI key.
- Upcoming subscriptions appear next to unpaid bills.
- The chart shows up to six months of paid bills, with your current subscription cost on top.

### Subscriptions

![Subscriptions page with a monthly total and three services](docs/screenshots/subscriptions.jpg)

Track services such as Netflix or cloud storage, monthly or yearly. The total converts yearly plans to a
monthly cost.

### Inventory

![Inventory page with search, category filters and item cards](docs/screenshots/inventory.jpg)

- Record what you own, how many, and where it is kept, with an optional photo.
- Search by name, or filter by category and location.
- Switch between shared items and the items in your own room.

### AI helper

![AI helper page in financial planner mode](docs/screenshots/ai-helper.jpg)

- **Financial** answers questions using your bills, subscriptions and budget.
- **Counselor** is for talking through stress, relationships and family matters.
- You can attach a photo or use voice input in browsers that support it.

AI answers can be wrong. They do not replace advice from a qualified professional.

### Profile

![Profile page with income, expense target and progress bar](docs/screenshots/profile.jpg)

Set your monthly income and a spending target, and see how your personal bills compare.

### Chat

![Chat page with contacts beside a conversation](docs/screenshots/chat.jpg)

A preview of the family chat screen. Messages are not sent to anyone yet: see
[Known limitations](#known-limitations).

### Admin

![Admin page with homes, family members and settings](docs/screenshots/admin.jpg)

Add homes and family members, choose a default currency from 30, and set your AI provider, key and model.

### On your phone

| Home | Bills | Add a bill | Offline |
| --- | --- | --- | --- |
| ![Home on a phone](docs/screenshots/mobile-home.jpg) | ![Bills on a phone](docs/screenshots/mobile-bills.jpg) | ![Form for adding a bill](docs/screenshots/mobile-add-bill.jpg) | ![Banner saying changes are saved on this device](docs/screenshots/mobile-offline.jpg) |

To install the app, select **Install app** in the sidebar, or on the Admin page on a phone. On an iPhone
or iPad, tap **Share**, then **Add to Home Screen**. When a new version is ready, the app asks before
updating.

## Quick start

You need [Node.js](https://nodejs.org) 20.19 or newer.

```bash
git clone https://github.com/Steveser1989/FamilyHub-Pro.git
cd FamilyHub-Pro
npm install
npm run dev
```

Open <http://localhost:5173>. No configuration is needed.

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the development server, without offline support |
| `npm run build` | Builds the site into `dist/` |
| `npm run preview` | Serves the build at <http://localhost:4173>, with install and offline support |
| `npm run typecheck` | Checks the TypeScript types |

## Configuration

Everything here is optional. Put the values in a file named `.env.local`, then restart the development
server or build again.

| Variable | Purpose |
| --- | --- |
| `VITE_GOOGLE_AI_KEY` | Default Gemini key for everyone who uses your site |
| `VITE_SUPABASE_URL` | Supabase project URL, for syncing devices |
| `VITE_SUPABASE_ANON_KEY` | Supabase anon key, for syncing devices |

> [!WARNING]
> Every `VITE_*` value ends up in the public JavaScript, where any visitor can read it. Restrict the
> Gemini key to your domain, and never put a Supabase `service_role` key here.

### AI key

The simplest way is to open **Admin > App Configuration** and enter your own Gemini or OpenAI key and
model name. The key is saved, unencrypted, in that browser only.

### Sync between devices

Connect a [Supabase](https://supabase.com) project to share data between devices. Changes made offline
are sent when the connection returns.

> [!WARNING]
> - The app has no sign-in. Anyone who can open your site can read and change everything in the
>   database, so put the site behind your host's password or access protection.
> - The first time a browser connects, the data in the database replaces what that browser had saved.
>   There is no import tool, so connect before you add anything.

1. Create a Supabase project.
2. Open its SQL editor and run the script below.
3. Add the project URL and anon key to `.env.local`.

<details>
<summary>Database script</summary>

```sql
create table properties (
  id text primary key, name text not null, address text, image_url text
);
create table reminders (
  id text primary key, title text not null, date text, time text, type text,
  person text, completed boolean default false, property_id text, repeat text
);
create table inventory (
  id text primary key, name text not null, category text, quantity numeric,
  location text, property_id text, is_private boolean default false,
  expiry_date text, image_url text
);
create table bills (
  id text primary key, category text, type text, title text, amount numeric,
  currency text, due_date text, is_paid boolean default false, property_id text, image_url text
);
create table subscriptions (
  id text primary key, category text, service_name text, cost numeric,
  currency text, cycle text, renewal_date text, icon text
);
create table contacts (
  id text primary key, name text not null, email text, avatar text,
  last_message text, online boolean, role text
);
create table profiles (
  id text primary key, name text, monthly_income numeric,
  monthly_expense_target numeric, language text
);

-- The app has no sign-in, so it connects as "anon".
grant select, insert, update, delete
  on properties, reminders, inventory, bills, subscriptions, contacts, profiles to anon;

-- Live updates between open devices.
alter publication supabase_realtime
  add table properties, reminders, inventory, bills, subscriptions, contacts;

-- The first home. The app expects one with the id 1.
insert into properties (id, name) values ('1', 'My home');
```

If row level security is turned on for these tables, the app cannot use them until you add policies for
`anon`.

</details>

## Deploy

Run `npm run build` and upload `dist/` to any static host. The site must use HTTPS and sit at the root of
its domain, such as `https://family.example.com/`. No server or rewrite rules are needed.

## Privacy

There is no tracking and no FamilyHub server. The app does contact these services:

| Service | When | What it receives |
| --- | --- | --- |
| Google Gemini or OpenAI | When you use an AI feature | Your messages and photos. The Financial helper also sends your bills, subscriptions, name, income and target. |
| Supabase | Only if you connect it | All data except settings and AI keys |
| ui-avatars.com | When family members are shown | The name shown on each avatar |
| Google Fonts and Unsplash | When the app loads | A normal request for a font or the sample home photo |

Voice input uses your browser's speech recognition, which may send audio to the browser's maker. Clearing
the browser's site data deletes everything that is not synced.

## Known limitations

- Chat messages are not delivered or saved. The call, photo and microphone buttons there do nothing, and
  the message board on Home is a sample.
- Inviting someone adds them to the list, but no email is sent.
- Reminders do not send notifications. The repeat setting is shown as a label, and later dates are not
  added to the calendar.
- The interface is in English only. The language setting switches voice input between Chinese and English.
- Amounts in different currencies are added together without conversion. The subscription total is rounded
  to a whole number.
- New bills and reminders use the UTC date by default, which can be a day off from yours.
- The spending progress on Profile counts all personal bills, not only this month's.
- The **Custom** AI provider currently works the same as Gemini.

## Built with

React 18, TypeScript, Vite, Tailwind CSS, Recharts, Workbox (through `vite-plugin-pwa`), and optionally
Supabase, Gemini and OpenAI.

```text
App.tsx       App shell, data and sync
features/     One file per page
components/   Navigation, dialogs, personal assistant, install and offline messages
hooks/        Page addresses, install prompt, online status
services/     Storage, offline queue, Supabase, AI and image resizing
public/       App icons
```

## Contributing

Issues and pull requests are welcome. Before opening a pull request, run `npm run typecheck` and
`npm run build`. If your change affects offline use, check it with `npm run preview`.

## License

[MIT](LICENSE)
