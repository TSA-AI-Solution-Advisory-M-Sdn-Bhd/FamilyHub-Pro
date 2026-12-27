// Tax paid in advance: CP500 for individuals, CP204 for companies.
//
// Sources, checked on 27 December 2026 (addresses in LINKS):
//   CP500 and CP502   LHDN page on advance payments, CP502 explanatory notes 2026
//   CP204 and CP204A  LHDN page on tax estimates, with the examples used to test this file
//   Company rates     Public Ruling 8/2025, table 5, and LHDN's 2026 tax guide
import { Cp204, Cp500 } from '../../types';
import { PdfSheet } from '../pdf';
import { PlannedReminder } from '../reminders';
import { LINKS } from './rules';
import { Text, formatDate, t } from '../i18n';

const pad = (value: number) => String(value).padStart(2, '0');
/** Months count from 0 and may run past December */
const isoDay = (year: number, month: number, day: number) => {
  const date = new Date(Date.UTC(year, month, day));
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
};
const round = (amount: number) => Math.round(amount * 100) / 100;

export interface Instalment { due: string; amount: number }

/** Equal whole ringgit; the last instalment takes the rest */
const split = (total: number, count: number): number[] => {
  const each = Math.floor(total / count);
  return Array.from({ length: count }, (_, i) => (i === count - 1 ? round(total - each * (count - 1)) : each));
};

/** A new total counts from one instalment on. What fell due before stays as it was. */
const revise = (amounts: number[], from: number, total: number): number[] => {
  const before = amounts.slice(0, from);
  const left = Math.max(0, total - before.reduce((sum, amount) => sum + amount, 0));
  return [...before, ...split(left, amounts.length - from)];
};

/** 10% of the part of the shortfall above 30% of the real tax. The same rule for CP500 and CP204. */
export const underestimatePenalty = (tax: number, estimate: number) => round(Math.max(0, tax - estimate - 0.3 * tax) * 0.1);
/** The lowest estimate without that penalty */
export const safeEstimate = (tax: number) => Math.ceil(tax * 0.7);

// --- CP500 ---
export const EMPTY_CP500: Cp500 = { total: 0, revisions: [], paid: {} };
export const CP500_REVISIONS = 2;

export const cp500Dates = (year: number) => [2, 4, 6, 8, 10, 12].map(month => isoDay(year, month, 1));

export const cp500Schedule = (year: number, cp500: Cp500): Instalment[] => {
  const amounts = cp500.revisions.reduce((current, { from, total }) => revise(current, from, total), split(cp500.total, 6));
  return cp500Dates(year).map((due, i) => ({ due, amount: amounts[i] }));
};

/** The first instalment a CP502 sent on this day changes, or -1 once it is too late */
export const cp502From = (year: number, date: string) =>
  (date > `${year}-10-31` ? -1 : cp500Dates(year).findIndex(due => due > date));

// --- CP204 ---
export const CP204_KINDS: Record<Cp204['kind'], Text> = { company: 'Company (Sdn Bhd or Bhd)', llp: 'LLP (PLT)', other: 'Trust or co-operative' };

export const newCp204 = (start: string): Cp204 => ({
  id: `${Date.now()}`, name: '', kind: 'company', start, months: 12, isNew: false, smallCompany: true,
  profit: null, lastEstimate: null, estimate: null, revisions: [], paid: {},
});

const startOf = ({ start }: Cp204) => start.split('-').map(Number) as [number, number, number];
/** The month (from 1) of the basis period in which the first instalment is due */
const firstMonth = ({ isNew }: Cp204) => (isNew ? 6 : 2);

export const cp204End = (company: Cp204) => {
  const [year, month] = startOf(company);
  return isoDay(year, month - 1 + company.months, 0); // A business can start mid-month, but its year closes at the end of one
};
export const cp204Year = (company: Cp204) => Number(cp204End(company).slice(0, 4));

export const cp204Deadline = (company: Cp204) => {
  const [year, month, day] = startOf(company);
  return company.isNew ? isoDay(year, month + 2, 0) : isoDay(year, month - 1, day - 31);
};

/** Form C and any balance: 7 months after the basis period */
export const cp204ReturnDate = (company: Cp204) => {
  const [year, month] = cp204End(company).split('-').map(Number);
  return isoDay(year, month + 7, 0);
};

/** A first basis period under 6 months needs no estimate */
export const cp204Needed = (company: Cp204) => !company.isNew || company.months >= 6;

/** From the second year: 85% of last year's estimate */
export const cp204Minimum = ({ isNew, lastEstimate }: Cp204) => (isNew ? 0 : Math.ceil(round((lastEstimate ?? 0) * 0.85)));

const COMPANY_BANDS: [number, number][] = [[150_000, 15], [600_000, 17], [Infinity, 24]];
export const companyTax = (profit: number, smallCompany: boolean) => {
  if (!smallCompany) return round(profit * 0.24);
  let floor = 0;
  return round(COMPANY_BANDS.reduce((tax, [top, rate]) => {
    const part = Math.max(0, Math.min(profit, top) - floor);
    floor = top;
    return tax + part * rate / 100;
  }, 0));
};

export const cp204Schedule = (company: Cp204): Instalment[] => {
  const [year, month] = startOf(company);
  const amounts = company.revisions.reduce(
    (current, { from, total }) => revise(current, from, total), split(company.estimate ?? 0, company.months),
  );
  return amounts.map((amount, i) => ({ due: isoDay(year, month - 2 + firstMonth(company) + i, 15), amount }));
};

/** When CP204A can be sent, and from which instalment (counted from 0) it can count */
export const cp204aWindows = (company: Cp204) => {
  const [year, month] = startOf(company);
  return ([6, 9, 11] as const).filter(number => number <= company.months).map(number => {
    const dueNow = number - firstMonth(company); // The instalment due in that month
    return {
      month: number,
      opens: isoDay(year, month - 2 + number, 1),
      closes: isoDay(year, month - 1 + number, 0),
      from: (number === 11 ? [dueNow + 1] : [dueNow, dueNow + 1]).filter(index => index < company.months),
    };
  });
};

// --- Calendar. No amounts: reminders are shared with the family. ---
const reminder = (id: string, title: string, date: string): PlannedReminder => ({ id, title, date, time: '09:00', person: 'Everyone' });

const openInstalments = (schedule: Instalment[], paid: Record<string, number>, today: string) =>
  schedule.map((item, i) => ({ ...item, i })).filter(item => item.amount > 0 && item.due >= today && paid[item.i] === undefined);

export const cp500Prefix = (year: number) => `tax-cp500-${year}-`;
export const cp500Reminders = (year: number, cp500: Cp500, today: string) =>
  openInstalments(cp500Schedule(year, cp500), cp500.paid, today)
    .map(({ i, due }) => reminder(`${cp500Prefix(year)}${i + 1}`, t('Pay tax instalment {number} of 6 (CP500)', { number: i + 1 }), due));

export const cp204Prefix = (company: Cp204) => `tax-cp204-${company.id}-`;
export const cp204Reminders = (company: Cp204, today: string) => {
  const name = company.name.trim() || t('the company');
  const prefix = cp204Prefix(company);
  return [
    reminder(`${prefix}estimate`, t('Last day to send CP204 for {name}', { name }), cp204Deadline(company)),
    ...openInstalments(cp204Schedule(company), company.paid, today)
      .map(({ i, due }) => reminder(`${prefix}${i + 1}`, t('Pay tax instalment {number} of {count} for {name} (CP204)', { number: i + 1, count: company.months, name }), due)),
    reminder(`${prefix}return`, t('Tax return and balance due for {name}', { name }), cp204ReturnDate(company)),
  ].filter(item => item.date >= today);
};

// --- Worksheets ---
const amountText = (amount: number) => amount.toLocaleString('en-MY', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const schedulePdf = (title: string, intro: string, details: [string, string][], schedule: Instalment[], paid: Record<string, number>, steps: string[]) => {
  const pdf = new PdfSheet(title);
  pdf.paragraph(intro);
  pdf.y += 8;
  details.forEach(([label, text]) => {
    pdf.text(PdfSheet.LEFT, pdf.y, label, { gray: 0.45 });
    pdf.text(PdfSheet.LEFT + 190, pdf.y, text, { bold: true });
    pdf.y += 14;
  });
  pdf.heading(t('Instalments (RM)'));
  schedule.forEach((item, i) => pdf.row([
    { text: String(i + 1), bold: true, gray: 0.3 }, { text: formatDate(item.due), x: 40 },
    { text: paid[i] === undefined ? t('Not paid') : t('Paid {amount}', { amount: amountText(paid[i]) }), x: 160, gray: 0.35 },
    { text: amountText(item.amount), align: 'right' },
  ]));
  pdf.row([{ text: t('Total'), bold: true }, { text: amountText(schedule.reduce((sum, item) => sum + item.amount, 0)), align: 'right', bold: true }], true);
  pdf.heading(t('How to send and pay'));
  pdf.y += 6;
  steps.forEach((step, i) => pdf.paragraph(`${i + 1}. ${step}`));
  pdf.footer(t('{title}. FamilyHub worksheet, not an LHDN form.', { title }));
  return pdf.toBytes(title);
};

export const cp500Steps = () => [
  t('LHDN works out CP500 itself and sends the notice at the start of the year. If it has not come by the end of February, look in MyTax or call 03-8911 1000.'),
  t('If the total is too high or too low, fill in Form CP502 and send it by hand, email, post or LHDN’s online feedback form, by 31 October. You can change it twice. LHDN answers with a new notice, CP503X.'),
  t('Pay each instalment at {address} within 30 days of its date, and mark it as paid here.', { address: LINKS.pay }),
];

export const cp204Steps = () => [
  t('Send CP204 online in MyTax ({address}): directors through OeF, tax agents through TAeF. Paper forms are not accepted.', { address: LINKS.myTax }),
  t('Pay each instalment by the 15th at {address}. A late instalment costs 10% more.', { address: LINKS.pay }),
  t('If the profit changes, send CP204A in the 6th, 9th or 11th month of the basis period.'),
];

const NOTICE: Text = 'Working paper made with FamilyHub, not an LHDN form or notice. LHDN’s own figures count.';

const newTotal = (total: number, from: number) => t('{amount}, from instalment {number}', { amount: `RM${amountText(total)}`, number: from + 1 });

export const cp500Pdf = (year: number, cp500: Cp500) => schedulePdf(
  t('CP500 instalments, year of assessment {year}', { year }), t(NOTICE),
  [
    [t('Total on the CP500 notice'), `RM${amountText(cp500.total)}`],
    ...cp500.revisions.map(({ from, total }, i): [string, string] => [t('CP502 change {number}', { number: i + 1 }), newTotal(total, from)]),
  ],
  cp500Schedule(year, cp500), cp500.paid, cp500Steps(),
);

export const cp204Pdf = (company: Cp204) => schedulePdf(
  t('CP204 tax estimate, year of assessment {year}', { year: cp204Year(company) }), t(NOTICE),
  [
    [t('Name'), company.name || '–'], [t('Type'), t(CP204_KINDS[company.kind])],
    [t('Basis period'), t('{start} to {end}, months: {count}', { start: formatDate(company.start), end: formatDate(cp204End(company)), count: company.months })],
    [t('Last day to send CP204'), formatDate(cp204Deadline(company))],
    ...(company.profit === null ? [] : [[t('Expected chargeable income'), `RM${amountText(company.profit)}`] as [string, string]]),
    ...(company.isNew ? [] : [[t('Lowest estimate allowed (85%)'), `RM${amountText(cp204Minimum(company))}`] as [string, string]]),
    [t('Tax estimate (CP204)'), `RM${amountText(company.estimate ?? 0)}`],
    ...company.revisions.map(({ month, from, total }): [string, string] => [t('CP204A, month {month}', { month }), newTotal(total, from)]),
    [t('Return and balance due'), formatDate(cp204ReturnDate(company))],
  ],
  cp204Schedule(company), company.paid, cp204Steps(),
);
