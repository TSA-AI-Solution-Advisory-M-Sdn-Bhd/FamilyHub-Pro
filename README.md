# FamilyHub Pro

FamilyHub Pro keeps a household's calendar, bills, subscriptions and belongings in one place, for one
home or several. It also guides a yearly family meeting and prepares a Malaysian income tax return. It
runs in the browser on phones and desktops, installs like an app, and keeps working offline. It is free
and open source, with no paid plans.

![Home page with today's reminders and unpaid bills](docs/screenshots/home.jpg)

- **Yours alone.** Data stays in your browser unless you connect your own database. With a database, everyone signs in
  with their name and a password from the family's admin. No email address is needed.
- **Works offline.** After your first visit, every page opens without a connection.
- **Your languages and currencies.** Switch between English, Simplified Chinese and Malay at any time, and
  keep each amount in its own currency.
- **Optional AI.** Bring your own Gemini or OpenAI key to scan bills and payslips, fill in your tax form
  and ask questions.

[Features](#features) | [Quick start](#quick-start) | [Configuration](#configuration) |
[Deploy](#deploy) | [Privacy](#privacy) | [Known limitations](#known-limitations)

## Features

All names and amounts in the screenshots are made up.

| Page | What you can do | With an AI key |
| --- | --- | --- |
| [Home](#home) | See today's reminders and unpaid bills, and switch between homes | Ask the personal assistant to add a bill or reminder |
| [Calendar](#calendar) | Plan by month, with categories and family members | |
| [Bills](#bills) | Track family and personal bills, with photos and a chart | Read a bill from a photo |
| [Subscriptions](#subscriptions) | See what monthly and yearly services cost each month | |
| [My Profile](#my-profile-income-and-target) | Record income and a spending target in any currency | Read payslips, EA forms, invoices and budgets |
| [Family Meeting](#family-meeting) | Look back on the year and plan the next one | Draft a summary, suggest questions and goals |
| [Income Tax](#income-tax-malaysia) | Prepare Form BE or Form B, and plan CP500 and CP204 | Fill in the form from documents, answer questions |
| [Inventory](#inventory) | Find what you own and where it is kept | |
| [AI Helper](#ai-helper) | Needs an AI key | Talk about money or personal matters |
| [Chat](#chat) | Preview only | |
| [Admin](#admin) | Manage homes, family members, sign-in accounts, currency and AI | |

The whole app works in [three languages](#languages) and with [32 currencies](#currencies-and-exchange-rates). You can
[install it and use it offline](#install-offline-use-and-devices).

### Home

- **Switch homes** from the menu at the top. The calendar, inventory and family bills follow your choice.
- **Today's reminders** for that home, in order of time, until you tick them off in the calendar.
- **Unpaid family bills**, counted for that home.
- **Shortcuts** to Bills, Subscriptions, Family Meeting, Income Tax, My Profile and Admin.
- **Language** button at the top on a phone. On a computer it is in the sidebar.

#### Personal assistant

The round button on Home and My Profile opens a small assistant. It needs an AI key.

- Type, speak or send a photo, such as "Dentist for Mia on Friday at 3" or a picture of a bill.
- It adds a family bill or a reminder to the selected home right away, then says what it added.
- Without a date or time in your message, it uses today and 9:00.

### Calendar

![Calendar page with a month view and a list of reminders](docs/screenshots/calendar.jpg)

- Move between months. Days with reminders have a dot: red for medical, blue for tutoring, grey for the rest.
- Tap a day, or the round button, to add a reminder. Tap a reminder to change or delete it.
- Each reminder has a title, date, time and one of five categories: Medical, Tutoring, Lifestyle, Work or Other.
- Assign it to a family member or to everyone.
- Mark it as daily, weekly or monthly. This is only a label for now: see [Known limitations](#known-limitations).
- The list beside the calendar shows the whole month. Tick a reminder when it is done, and again to undo that.
- Bills, tax instalments, meeting goals and check-ins can add their own dates here. If you change or delete a date
  from the tax or meeting page, updating the calendar on that page puts the original back.

### Bills

![Bills page with a monthly chart, pending bills and history](docs/screenshots/bills.jpg)

- **Family and personal bills** are kept apart. Family bills belong to a home, and personal bills do not.
- **Add a bill** with its type (electricity, water, gas, internet or other), amount, currency, due date, a note and
  a photo of the receipt.
- **Calendar reminder** at 9:00 on the due date, if you tick the box.
- **Scan Bill** reads the type, amount, currency and due date from a photo, for you to check before saving. This
  needs an AI key.
- **Pending bills** are sorted by due date, with upcoming subscriptions among them.
- **Pay** moves a bill to the history, which is grouped by month.
- **Tap a bill** to see its details and photo, to change or delete it, or to set a paid bill back to unpaid. The
  calendar reminder you added with it changes too. Subscriptions are changed on their own page.
- **The chart** shows the last six months with paid bills, with your current subscription cost on top. Before you
  have paid any, it shows the pending bills by type.
- **Add a subscription** from the same form by choosing that type.
- **AI Plan** opens the [Financial helper](#ai-helper).

### Subscriptions

![Subscriptions page with a monthly total and three services](docs/screenshots/subscriptions.jpg)

- Track services such as Netflix or cloud storage, for the family or for yourself.
- Each has a name, price, currency, monthly or yearly cycle, and next renewal date.
- The total shows the cost of one month: yearly plans are divided by twelve, and other currencies are converted.
- Tap a service to change or delete it.

### My Profile: income and target

![Profile page with monthly income in three currencies and an expense target](docs/screenshots/profile.jpg)

#### Monthly income and expense target

- Type any amount. Changes save as you type.
- Add as many incomes as you have: salary, business sales, rent, dividends or other income.
- Give each its own currency, such as a salary in MYR, customers in USD and rent in CNY. The total is shown in your
  own currency.
- For income in another currency, say where you earn it, because that decides how Malaysia taxes it.
- Set a monthly expense target, also in any currency. A bar shows how much of it this month's personal bills use.

#### Scan a document

Take a photo, or choose a picture or a PDF of up to 10 MB. This needs an AI key.

- It reads payslips, EA forms, invoices, sales reports, rent receipts, dividend vouchers and household budgets.
- From a payslip or EA form it takes the pay before deductions, your EPF, SOCSO and EIS, monthly tax (PCB) and zakat.
- From a budget it takes the total for one month, as your expense target.
- You compare the figures with the document first. Nothing is saved until you press **Save**.

#### Income records

![Income in US dollars with Bank Negara's rate and the amount in ringgit](docs/screenshots/income-dialog.jpg)

- Keep each payslip, EA form, sale, rent, dividend or other income, for a month or a whole year.
- Records fill in your LHDN form by themselves. Months without a record use your monthly income as an estimate.
- If you add an EA form, payslips from the same employer and year are not counted twice.
- For income in another currency, choose one of four cases:

| Where you earned it | On the LHDN form |
| --- | --- |
| In Malaysia, even if a customer abroad pays you | Taxed like other Malaysian income |
| Abroad, and taxed there | Left out as exempt until 31 December 2036, with a note to report it |
| Abroad, and not taxed there | Taxed when you bring the money to Malaysia |
| Abroad, and the money stays there | Left out, with a note to change it when you bring the money in |

### Currencies and exchange rates

- Choose from 32 currencies for every income, target, bill, subscription and tax receipt.
- Amounts keep the currency you typed. Only totals are converted, to the currency you choose in Admin.
- **Totals** use today's rate from central banks, with its date shown. Rates older than 12 hours are loaded again when
  you use the app. Offline, the last ones stay in use.
- A currency whose rate has not loaded is named and left out of the total, so the total never uses a wrong rate.
- **The tax form** uses Bank Negara Malaysia's rate on the day you were paid, or the average of the month or year when
  you give no day. Each record keeps its rate.
- If Bank Negara does not publish a currency, the app uses an average of other central banks and says so.
- You can type the rate your bank used instead.

### Family meeting

Once a year, look back together and plan the next year. From October, the page opens on the current year. Before that,
it opens on last year, so you can follow the plan you made.

**1. Prepare**

- Set the date, time and place, and add the meeting to the calendar.
- Family members from Admin are already on the list. Add children and grandparents, or leave someone out.
- Everyone answers five short questions: a best moment, a thank you, something hard, one thing to do differently and a
  wish.
- Follow the agenda for one hour, split into five parts.

**2. Look back**

![Look back step with answers, a chart of the year's bills and totals by type](docs/screenshots/meeting.jpg)

- Read everyone's answers together.
- See the year in numbers: family bills by month and type, subscriptions, unpaid bills and finished reminders.
- Compare with the year before, and with the budget you planned. Only months with bills in both years are compared,
  and personal bills are left out.
- Mark last year's goals as done, partly done, not yet or dropped. Carry over the ones you want to try again.
- Write a few lines about the year. They go at the top of your notes.

**3. Plan**

![Plan step with wishes for the next year and family goals](docs/screenshots/meeting-plan.jpg)

- Set goals in six areas: time together, money, home, health, learning and other. Each has a person who leads it, a
  first step and an optional date.
- Plan the money for the year, starting from what you spent. Add costs such as a holiday, school, insurance, savings or
  gifts.
- Note the dates to keep free. The app suggests the last day for the tax return and renewals of yearly subscriptions.
- Write down what you agree on, and who does it.

**4. Follow up**

- Add the goals, the dates, check-ins in March, June and September, and the next meeting to the calendar with one
  button. Press it again after a change to update them.
- Update the goals at each check-in.
- Download the notes as a PDF, with a line for everyone to sign.

With an AI key, the app can draft the summary of the year, and suggest up to three questions and four goals. The names
of family members are replaced before anything is sent.

### Income tax (Malaysia)

![Income tax page with the choice between Form BE and Form B, and the estimate](docs/screenshots/tax.jpg)

Prepares the return of a resident, for the years of assessment 2025 and 2026. Choose the form at the top:

| Form | For | Last day online |
| --- | --- | --- |
| **Form BE** | Salary, rent, dividends and other income, but no business | 30 April |
| **Form B** | A business of your own or a partnership, with or without a salary | 30 June |

LHDN has usually accepted online returns for 15 more days.

> [!IMPORTANT]
> The app cannot send anything to LHDN. LHDN accepts only online returns from individuals since year of
> assessment 2023, so you enter the figures in e-BE or e-B on [MyTax](https://mytax.hasil.gov.my) yourself.
> CP204 is also sent online there. The results are estimates, not tax advice.

The rules were checked against LHDN and Ministry of Finance documents in December 2026. LHDN had not yet
published its relief list and forms for 2026, so that year uses the 2025 ones with the Budget 2026 changes.

#### The form

- **Estimate while you type.** See the tax to pay or the refund, your income, reliefs, taxable income, tax paid and the
  days left to file. It is at the top of the page, or beside the form on a wide screen.
- **Five situations.** Single, married with separate assessment, married to a spouse without income, or joint assessment
  in the husband's or wife's name.
- **Income.** Employment, dividends, rent, interest, royalties, pension, and foreign income brought to Malaysia. The 2%
  tax on dividends above RM100,000 is included, and for 2026 the same tax on profit from an LLP.
- **Reliefs.** Every group of LHDN's list, with its limits applied and a bar that shows how much you have used.
- **Donations.** Ten kinds of approved gifts, with their limits.
- **Tax already paid and rebates.** PCB, CP500, tax on agent commission, zakat, umrah levy, tax deducted at source and
  foreign tax. The RM400 rebates for lower incomes are added for you.

<details>
<summary>All reliefs and their limits</summary>

| Relief | Limit (RM) | Details |
| --- | --- | --- |
| Yourself and dependent relatives | 9,000 | Added for you |
| Medical care for parents and grandparents | 8,000 | Check-up and vaccination up to 1,000 |
| Equipment for a disabled person | 6,000 | |
| You are disabled | 7,000 | |
| Your education | 7,000 | Upskilling courses up to 2,000 |
| Medical, for you, your spouse or child | 10,000 | Vaccination, dental and check-ups up to 1,000 each, a child's learning disability up to 6,000 (10,000 for 2026) |
| Lifestyle: books, computer, phone, internet, hobby courses | 2,500 | |
| Sports | 1,000 | |
| Breastfeeding equipment | 1,000 | |
| Childcare and kindergarten | 3,000 | |
| SSPN savings | 8,000 | |
| Spouse or alimony | 4,000 | |
| Disabled spouse | 6,000 | |
| Each unmarried child | 2,000 to 16,000 | Depends on age, studies and disability; can be shared by half |
| EPF and life insurance | 7,000 | EPF up to 4,000, life insurance or more voluntary EPF up to 3,000 |
| Private retirement scheme | 3,000 | |
| Education and medical insurance | 4,000 | |
| SOCSO | 350 | |
| EV charging and food composting | 2,500 | For 2026 also food waste grinders and home CCTV |
| First home loan interest | 7,000 | 5,000 if the home cost RM500,001 to RM750,000 |
| Malaysian attractions and culture | 1,000 | Only for 2026 |

</details>

#### Form B: your business

- Profit and loss account of your main business: sales, stock, purchases and ten kinds of expenses.
- Tax adjustments: expenses that tax law does not allow, and capital allowances.
- The taxable income is worked out like LHDN's worksheet HK-1.
- Other businesses, partnerships, foreign business income, and losses of this and earlier years.
- What you can carry forward to next year, for losses and capital allowances.

#### Filled in for you

| From | Goes into |
| --- | --- |
| Income records | Employment, business sales, rent, dividends, other and foreign income, EPF, SOCSO, PCB and zakat |
| Monthly income | An estimate for the months without a record |
| Paid internet bills in ringgit | Lifestyle relief. Remove any bill that is not in your name. |
| CP500 instalments you ticked as paid | Tax already paid |

Each amount says where it came from. Type a figure to replace it. Internet bills are added on top.

#### Receipts

- Record what you can claim as you spend, under the right item of the form.
- For a receipt in another currency, the app uses the rate of the day you paid.
- Business expenses and donations can be filed here too.

#### Tax assistant

Needs an AI key.

- Send your EA form or a receipt as a photo or PDF, or ask a question in any language.
- It suggests changes to the form and shows the old and new amounts. Nothing changes until you apply them, and you can
  undo it.
- It knows your current figures, the rules of the year and the latest LHDN announcements.

#### Submit

- A list of things to check first, such as missing EPF, estimates that need a real figure, and claims above their limit.
- Download the completed worksheet as a PDF or for Excel. It has the same item numbers as LHDN's form, and lists your
  receipts. Your name and tax number are optional.
- Steps for filing in MyTax, and a button to copy each figure.

#### CP500 and CP502

![CP forms tab with six CP500 instalments](docs/screenshots/tax-cp.jpg)

For people with business, rent or royalty income.

- Enter the total on your notice to see the six instalments, from 1 March to 1 January of the next year.
- Tick what you have paid. Paid amounts go into your form, and instalments more than 30 days past their date are marked
  as late.
- Work out a change with **CP502**, up to twice a year. The app suggests a total from your form, and warns when it is
  low enough for a penalty.

#### CP204 and CP204A

For companies, LLPs, trusts and co-operatives. You can add more than one.

- Estimate the tax from the expected profit, with the lower rates for small companies. Trusts and co-operatives enter
  their own estimate.
- Check it against the minimum of 85% of last year's estimate, and against the penalty for a low estimate.
- See the last day to send CP204, every instalment and the date of the tax return. Financial years of 1 to 18 months and
  new businesses are covered.
- Plan a change with **CP204A** in month 6, 9 or 11.

For both CP500 and CP204, you can add the dates to the family calendar and download the schedule as a PDF. Calendar
reminders never contain amounts.

<details>
<summary>Other forms explained in the app</summary>

| For | Forms |
| --- | --- |
| Yourself | EA, TP1, TP3, CP30, CP38 |
| Employers | CP39, EA, E with CP8D, CP58, CP22, CP22A, CP21 |
| Companies and LLPs | CP204A, CP204B, CP205, CP207, Form C |

The app says what each form is for and when it is due. It does not fill them in, except for the CP204A calculation
above.

</details>

#### LHDN tab

![LHDN tab with the latest announcements and deadlines](docs/screenshots/tax-lhdn.jpg)

- The latest LHDN announcements, with links. The last list stays readable offline.
- Deadlines, who has to file, and the tax rates.
- What is new for 2026, and what Budget 2027 proposes for 2027.
- Links to the official pages, and LHDN's phone number.

### Inventory

![Inventory page with search, category filters and item cards](docs/screenshots/inventory.jpg)

- Record what you own with a name, quantity, place, category and optional photo.
- Nine categories: food, supplies, electronics, tools, medical, clothing, furniture, documents and other.
- Pick a common place, such as the kitchen or garage, or type your own. Your own places become filters too.
- Search by name, and filter by category and place.
- Switch between shared items and the items in your own room.
- Tap an item to change or delete it.

### AI helper

![AI helper page in financial planner mode](docs/screenshots/ai-helper.jpg)

Needs an AI key.

- **Financial** answers questions about budgets, savings, loans, insurance and investments, using your bills,
  subscriptions, income and target.
- **Counselor** is for talking through stress, relationships, work and family matters. It does not receive your bills or
  income.
- Attach a photo, or use voice input in browsers that support it.
- It answers in the language you write in. Conversations are not saved.

AI answers can be wrong. They do not replace advice from a qualified professional.

### Chat

![Chat page with contacts beside a conversation](docs/screenshots/chat.jpg)

A preview of the family chat screen. Messages are not sent to anyone yet: see
[Known limitations](#known-limitations).

### Admin

![Admin page with today's exchange rates, homes and family members](docs/screenshots/admin.jpg)

- **Homes.** Add homes with a name, address and photo. Tap a home to change or delete it. Deleting a home also deletes
  its family bills, reminders and items. The app first shows how many there are, and always keeps one home.
- **Family members.** Add a spouse, parent, child or other relative by email address. The part before the @ becomes
  the name, which you can then choose in the calendar and the family meeting. After you remove someone, reminders and
  meeting notes keep the name.
- **Sign-in accounts**, once a database is connected. An admin adds an account with a name and password, and can
  later change the name, role or password, or remove it. Removing an account ends its access at once.
- **Currency** for all totals, and today's rates of the most common ones.
- **Language**, also available in the sidebar and on My Profile.
- **AI provider.** Choose Google Gemini or OpenAI, and enter your own key and model.

### Languages

| 简体中文 | 简体中文 | Bahasa Melayu |
| --- | --- | --- |
| ![Home page in Chinese](docs/screenshots/mobile-chinese-home.jpg) | ![Income tax page in Chinese](docs/screenshots/mobile-chinese.jpg) | ![Profile page in Malay](docs/screenshots/mobile-malay.jpg) |

- Switch between English, Simplified Chinese and Malay at any time, without reloading.
- The first time, the app follows your browser.
- Downloads, dates and AI answers use the same language. What you typed yourself is not translated.

### Install, offline use and devices

| Home | Bills | Add a bill | Offline |
| --- | --- | --- | --- |
| ![Home on a phone](docs/screenshots/mobile-home.jpg) | ![Bills on a phone](docs/screenshots/mobile-bills.jpg) | ![Form for adding a bill](docs/screenshots/mobile-add-bill.jpg) | ![Banner saying changes are saved on this device](docs/screenshots/mobile-offline.jpg) |

- **Phone, tablet and computer.** Phones have a bar at the bottom, and wide screens have a sidebar with every page.
- **Install.** Select **Install app** in the sidebar, or on the Admin page on a phone. On an iPhone or iPad, tap
  **Share**, then **Add to Home Screen**. Where the system supports it, the app icon has shortcuts to Calendar, Bills and
  Inventory.
- **Offline.** After your first visit, every page opens without a connection, and a banner says that changes are saved on
  the device. AI features, LHDN news and new exchange rates need the internet.
- **Updates.** When a new version is ready, the app asks before updating, so a half-filled form is not lost.
- **Storage.** Photos are made smaller before saving, and the app tells you when the browser's storage is full.
- **Sign-in and sync.** Optional, with your own database: see [Sign-in and sync](#sign-in-and-sync). After signing in once,
  the app also opens offline.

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
| `VITE_SUPABASE_URL` | Supabase project URL, for sign-in and sync |
| `VITE_SUPABASE_ANON_KEY` | Supabase anon or publishable key, for sign-in and sync |
| `SUPABASE_SERVICE_ROLE_KEY` | Lets the server function `api/users.js` manage accounts. Secret. |
| `SETUP_CODE` | A long random text that you choose. Whoever creates the first account has to enter it. Secret. |

Vercel's Supabase integration sets `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`, which work in place of
the two `VITE_SUPABASE_*` values.

> [!WARNING]
> Every `VITE_*` and `NEXT_PUBLIC_SUPABASE_*` value ends up in the public JavaScript, where any visitor can read it.
> Restrict the Gemini key to your domain, and never give the `service_role` key or the setup code such a name.

### AI key

The simplest way is to open **Admin > App Configuration** and enter your own Gemini or OpenAI key and
model name. The key is saved, unencrypted, in that browser only.

### Sign-in and sync

Connect a [Supabase](https://supabase.com) project to share data between devices. Everyone then signs in with their
name and a password. Changes made offline are sent when the connection returns.

1. Create a Supabase project.
2. Open its SQL editor and run [`supabase/schema.sql`](supabase/schema.sql).
3. Set the four Supabase values from the table above, in `.env.local` or in the settings of your host.
4. Open the site and create the first account with your setup code. It is the admin.
5. Add the rest of the family under **Admin > Sign-in accounts**.

How it works:

- **Who can read the data.** The database only answers people with an account in the app. The public key alone shows
  nothing, and neither does signing up with Supabase directly.
- **Passwords** are kept by Supabase Auth, which stores them hashed and limits the number of attempts. The app turns a
  name into an internal address ending in `@users.familyhub.internal`, because Supabase needs one. No mail is sent to it.
- **Names** can be in any language, and capitals make no difference when signing in. Each name can be used once. When an
  admin changes a name, that person signs in with the new one.
- **What is shared.** Everyone who signs in can see and change the homes, calendar, bills, subscriptions, inventory, family
  members and meetings. The profile, with its monthly income and target, is only for its owner.
- **What stays on the device.** Settings, AI keys, income records and income tax. Income and tax are kept apart for each
  person who signs in on the same browser.
- **Signing out** removes the family's data from the device, but not the income and tax records.

> [!WARNING]
> The first time a browser connects, the data in the database replaces what that browser had saved. There is no import
> tool, so connect before you add anything.

<details>
<summary>Already connected before there was a sign-in?</summary>

Run `supabase/schema.sql` once more. It keeps your data, adds the missing tables, and closes the database to anyone who is
not signed in. Then continue with step 3. Profiles are now separate for each person, so enter your name and monthly income
again.

</details>

## Deploy

Run `npm run build` and upload `dist/` to any static host. The site must use HTTPS and sit at the root of
its domain, such as `https://family.example.com/`. No rewrite rules are needed.

Two parts need server functions, which Vercel runs from the `api/` folder by itself:

- `api/users.js` manages the accounts. Without it, people can sign in, but nobody can add an account.
- `api/lhdn-news.js` reads LHDN's news, because LHDN's site does not let other sites read it from the browser. Without it,
  the page links to LHDN's news instead.

To deploy from your computer to Vercel, without connecting a Git repository:

1. Run `npx vercel link` in this folder, create a project, and choose not to connect a repository.
2. In the project on vercel.com, open **Storage** and create a Supabase database. This sets the Supabase values.
3. Add `SETUP_CODE` under **Settings > Environment Variables**.
4. Run `supabase/schema.sql` in the SQL editor of the new database.
5. Run `npx vercel --prod`.

## Privacy

There is no tracking and no FamilyHub server. The app does contact these services:

| Service | When | What it receives |
| --- | --- | --- |
| Google Gemini or OpenAI | When you use an AI feature | Your messages, photos and scanned files. The Financial helper also sends your bills, subscriptions, name, income and target. The tax assistant sends the figures and receipts on your form, bills and subscriptions, but not your name, tax number, business details or the names of employers and customers. The family meeting sends answers, goals and totals, with the names of family members replaced. |
| Supabase | Only if you connect it | Names and passwords for signing in, and all data except settings, AI keys, income records and income tax. The profile includes your total monthly income and target. |
| api.frankfurter.dev | When something is in another currency, or when you open Admin or Income Tax | Currency codes and dates, never amounts |
| Your own host | When you open the LHDN tab, the sign-in page or change an account | A request for the latest news, which the server function fetches from hasil.gov.my. For accounts, the name and password. |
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
- The name and role of a family member cannot be changed. Remove the person and add them again.
- Renewal dates of subscriptions do not move forward by themselves.
- Personal bills and subscriptions, and items in your own room, are listed apart, but everyone who signs in can see them.
- People cannot change their own password. An admin sets a new one, which also signs that person out on other devices
  within an hour.
- Without a database there is no sign-in, and anyone who can open the browser can open the app.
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
api/          Server functions for accounts and LHDN news
hooks/        Page addresses, install prompt, online status, exchange rates for income
locales/      Chinese and Malay texts
supabase/     Database script
services/     Storage, offline queue, sign-in, Supabase, AI, PDF, languages, exchange rates, and the income, tax and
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
