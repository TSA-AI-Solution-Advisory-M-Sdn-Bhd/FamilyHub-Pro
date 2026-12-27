# FamilyHub Pro

FamilyHub Pro keeps a household's calendar, bills, subscriptions and belongings in one place, for one
home or several. It also guides a yearly family meeting and prepares a Malaysian income tax return. It
runs in the browser on phones and desktops, installs like an app, and keeps working offline. It is free
and open source, with no paid plans.

![Home page with today's reminders and unpaid bills](docs/screenshots/home.jpg)

- **No account needed.** Data stays in your browser unless you connect your own database.
- **Works offline.** After your first visit, every page opens without a connection.
- **Your languages and currencies.** Switch between English, Simplified Chinese and Malay at any time, and
  keep each amount in its own currency.
- **Optional AI.** Bring your own Gemini or OpenAI key to scan bills and payslips, fill in your tax form
  and ask questions.

[Features](#features) | [Quick start](#quick-start) | [Configuration](#configuration) |
[Deploy](#deploy) | [Privacy](#privacy) | [Known limitations](#known-limitations)

## Features

All names and amounts in the screenshots are made up.

### Home

The first screen shows the number of unpaid family bills and today's reminders for the selected home.
Switch homes from the menu at the top. The calendar, inventory and family bills follow your choice. On a
phone, the globe beside it changes the language.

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
- Bills in other currencies keep their own amount, and are converted for the totals.

### Subscriptions

![Subscriptions page with a monthly total and three services](docs/screenshots/subscriptions.jpg)

Track services such as Netflix or cloud storage, monthly or yearly. The total converts yearly plans to a
monthly cost, and other currencies to yours.

### Income and spending target

![Profile page with monthly income in three currencies and an expense target](docs/screenshots/profile.jpg)

On **My Profile**, type what your family earns and what you want to spend each month.

- **Any amount, any currency.** Add as many incomes as you have, such as a salary in MYR, customers in USD
  and rent in CNY. The total is shown in your own currency.
- **Scan.** Take a photo or choose a PDF of a payslip, EA form, invoice, rent receipt, dividend voucher or
  budget. The app reads the figures for you to check, and saves nothing until you press **Save**. This needs
  an AI key.
- **Income records.** Keep each payslip or invoice. They fill in your LHDN form by themselves, and months
  without a record use your monthly income as an estimate.
- **Exchange rates.** Each record keeps the rate used for tax: Bank Negara Malaysia's rate on the day you
  were paid, or the average of the month or year when you give no day. You can type your bank's rate instead.

![Income in US dollars with Bank Negara's rate and the amount in ringgit](docs/screenshots/income-dialog.jpg)

The page also shows how this month's personal bills compare with your target.

### Family meeting

Once a year, look back together and plan the next year. The page has four steps:

1. **Prepare.** Set the date and add who is coming, including children and grandparents. Everyone answers
   five short questions, such as their best moment and what should change. An agenda for one hour is
   included.
2. **Look back.** Read the answers together, and see the year in numbers from your bills, subscriptions
   and calendar. Go through the goals you set last year, and carry over the ones you want to try again.
3. **Plan.** Set goals with a person who leads each one and a first step. Plan the money, the dates to
   keep free and what you agree on.
4. **Follow up.** Add the plan to the calendar with one button, with check-ins in March, June and
   September. Download the notes as a PDF with a line for everyone to sign.

![Look back step with answers, a chart of the year's bills and totals by type](docs/screenshots/meeting.jpg)

![Plan step with wishes for the next year and family goals](docs/screenshots/meeting-plan.jpg)

- Personal bills are left out of the numbers.
- The comparison with the year before uses only the months that have bills in both years.
- With an AI key, the app can draft a summary of the year and suggest questions and goals.

### Income tax (Malaysia)

![Income tax page with the choice between Form BE and Form B, and the estimate](docs/screenshots/tax.jpg)

Prepares the return of a resident, for the years of assessment 2025 and 2026. Choose the form at the top:

| Form | For | Last day online |
| --- | --- | --- |
| **Form BE** | Salary, rent, dividends and other income, but no business | 30 April |
| **Form B** | A business of your own or a partnership, with or without a salary | 30 June |

LHDN has usually accepted online returns for 15 more days.

- **The form fills itself where it can.** Your income records, monthly income, paid internet bills and CP500
  payments go in, and each amount says where it came from. Type a figure to replace it.
- **Form B** includes the profit and loss account of your main business and works out the taxable income like
  LHDN's worksheet HK-1. Losses, partnerships and the spouse's income are covered.
- **Receipts.** Record what you can claim during the year, and see how much of each limit is left.
- **Assistant.** Send your EA form or a receipt, or ask a question in any language. It suggests changes to
  the form, and nothing changes until you apply them. This needs an AI key.
- **Submit.** Download a completed worksheet as a PDF or for Excel, with the same item numbers as LHDN's form.
- **LHDN.** The latest LHDN announcements, deadlines, tax rates, changes for this year and next, and links
  to the official pages.

![LHDN tab with the latest announcements and deadlines](docs/screenshots/tax-lhdn.jpg)

#### CP500, CP204 and other CP forms

![CP forms tab with six CP500 instalments](docs/screenshots/tax-cp.jpg)

- **CP500**, for people with business, rent or royalty income. Enter the total on your notice to see the six
  instalments, tick what you have paid, and work out a change with **CP502**. Paid amounts go into your form.
- **CP204**, for companies, PLTs, trusts and co-operatives. Estimate the tax, check it against the 85%
  minimum, see each instalment, and plan a change with **CP204A** in month 6, 9 or 11.
- Add the dates to the family calendar, and download the schedule as a PDF.
- A short guide says what the other forms are for, such as EA, TP1, TP3, CP22, CP39 and CP58.

> [!IMPORTANT]
> The app cannot send anything to LHDN. LHDN accepts only online returns from individuals since year of
> assessment 2023, so you enter the figures in e-BE or e-B on [MyTax](https://mytax.hasil.gov.my) yourself.
> CP204 is also sent online there. The results are estimates, not tax advice.

The rules were checked against LHDN and Ministry of Finance documents in December 2026. LHDN had not yet
published its relief list and forms for 2026, so that year uses the 2025 ones with the Budget 2026 changes.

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

### Chat

![Chat page with contacts beside a conversation](docs/screenshots/chat.jpg)

A preview of the family chat screen. Messages are not sent to anyone yet: see
[Known limitations](#known-limitations).

### Admin

![Admin page with today's exchange rates, homes and family members](docs/screenshots/admin.jpg)

Add homes and family members, choose the currency for totals from 32, see today's exchange rates, and set
your AI provider, key and model.

### Languages

| 简体中文 | 简体中文 | Bahasa Melayu |
| --- | --- | --- |
| ![Home page in Chinese](docs/screenshots/mobile-chinese-home.jpg) | ![Income tax page in Chinese](docs/screenshots/mobile-chinese.jpg) | ![Profile page in Malay](docs/screenshots/mobile-malay.jpg) |

Choose English, Simplified Chinese or Malay in the sidebar, at the top of Home on a phone, or on My Profile.
The first time, the app follows your browser. Downloads, dates and AI answers use the same language. What
you typed yourself is not translated.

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
git clone https://github.com/TSA-AI-Solution-Advisory-M-Sdn-Bhd/FamilyHub-Pro.git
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
create table meeting_entries (
  id text primary key, year integer not null, kind text not null, topic text, text text,
  note text, person text, date text, time text, amount numeric, status text
);

-- The app has no sign-in, so it connects as "anon".
grant select, insert, update, delete
  on properties, reminders, inventory, bills, subscriptions, contacts, profiles, meeting_entries to anon;

-- Live updates between open devices.
alter publication supabase_realtime
  add table properties, reminders, inventory, bills, subscriptions, contacts, meeting_entries;

-- The first home. The app expects one with the id 1.
insert into properties (id, name) values ('1', 'My home');
```

If row level security is turned on for these tables, the app cannot use them until you add policies for
`anon`.

</details>

<details>
<summary>Already connected before the family meeting was added?</summary>

Run this before you use the Family Meeting page. Until then, meetings stay on the device where you wrote
them, and adding the table later replaces them with the empty table.

```sql
create table meeting_entries (
  id text primary key, year integer not null, kind text not null, topic text, text text,
  note text, person text, date text, time text, amount numeric, status text
);
grant select, insert, update, delete on meeting_entries to anon;
alter publication supabase_realtime add table meeting_entries;
```

</details>

## Deploy

Run `npm run build` and upload `dist/` to any static host. The site must use HTTPS and sit at the root of
its domain, such as `https://family.example.com/`. No server or rewrite rules are needed.

The LHDN news on the Income Tax page is the one part that needs a small server function, because LHDN's
site does not let other sites read it from the browser. Vercel should pick up `api/lhdn-news.js` by itself;
this has not been tested on a live deployment yet. On hosts without functions, the page links to LHDN's
news instead.

## Privacy

There is no tracking and no FamilyHub server. The app does contact these services:

| Service | When | What it receives |
| --- | --- | --- |
| Google Gemini or OpenAI | When you use an AI feature | Your messages, photos and scanned files. The Financial helper also sends your bills, subscriptions, name, income and target. The tax assistant sends the figures and receipts on your form, bills and subscriptions, but not your name, tax number, business details or the names of employers and customers. The family meeting sends answers, goals and totals, with the names of family members replaced. |
| Supabase | Only if you connect it | All data except settings, AI keys, income records and income tax. The profile includes your total monthly income and target. |
| api.frankfurter.dev | When something is in another currency, or when you open Admin or Income Tax | Currency codes and dates, never amounts |
| Your own host | When you open the LHDN tab | A request for the latest news, which the server function fetches from hasil.gov.my |
| ui-avatars.com | When family members are shown | The name shown on each avatar |
| Google Fonts and Unsplash | When the app loads | A normal request for a font or the sample home photo |

Voice input uses your browser's speech recognition, which may send audio to the browser's maker. Clearing
the browser's site data deletes everything that is not synced.

## Known limitations

- Chat messages are not delivered or saved. The call, photo and microphone buttons there do nothing, and
  the message board on Home is a sample.
- Inviting someone adds them to the list, but no email is sent.
- Income tax covers residents only, not non-residents (Form M). The balance sheet in Form B, pioneer status
  and other incentives, balancing charges, income of earlier years and the details of foreign income are not
  included. Company returns (Form C) are not covered, only the CP204 estimate.
- Tax and income records are not synced or backed up, so download the worksheet to keep a copy.
- Totals use today's exchange rate, also for older bills. The tax form uses the rate saved with each income.
- Reminders do not send notifications. The repeat setting is shown as a label, and later dates are not
  added to the calendar.
- LHDN's announcements appear in the language LHDN wrote them in.
- New bills and reminders use the UTC date by default, which can be a day off from yours.
- The **Custom** AI provider currently works the same as Gemini.

## Built with

React 18, TypeScript, Vite, Tailwind CSS, Recharts, Workbox (through `vite-plugin-pwa`), and optionally
Supabase, Gemini and OpenAI.

```text
App.tsx       App shell, data and sync
features/     One file per page
components/   Navigation, dialogs, personal assistant, and the parts of the income, tax and meeting pages
api/          Server function for LHDN news
hooks/        Page addresses, install prompt, online status, exchange rates for income
locales/      Chinese and Malay texts
services/     Storage, offline queue, Supabase, AI, PDF, languages, exchange rates, and the income, tax and
              meeting logic
public/       App icons
```

## Contributing

Issues and pull requests are welcome. Before opening a pull request, run `npm run typecheck` and
`npm run build`. If your change affects offline use, check it with `npm run preview`.

### Adding a tax year

The tax rules are in `services/tax/rules.ts`, with their sources at the top. Add an entry to `TAX_YEARS` with
the limits, rates and dates from LHDN's own pages. `due` holds the last days for Form BE and Form B. The item
numbers are written as on Form BE, and `taxRules` changes them for Form B. The form, calculation, downloads and
assistant all read from it.

### Adding a language

English text is the key: `t('Monthly income')` looks up the translation and falls back to English.

1. Copy `locales/ms.ts` to a new file and translate the right-hand side. Keep the names in braces, such as
   `{amount}`.
2. Add the language to `LANGUAGES` and `LOADERS` in `services/i18n.ts`.

`npm run typecheck` lists every text that is still missing.

## License

[MIT](LICENSE)
