import { MeetingEntry } from '../../types';
import { PdfSheet } from '../pdf';
import { joinText, t, tName } from '../i18n';
import { EVERYONE, QUESTIONS, STATUSES, answerId, longDate } from './model';
import { BudgetRow, YearStats, budgetTotal } from './stats';

interface Notes {
  year: number;
  people: string[];
  entries: MeetingEntry[];
  stats: YearStats;
  budget: BudgetRow[];
  money: (amount: number) => string;
}

const shortDate = (date: string) => (date ? longDate(date, { day: 'numeric', month: 'short', year: 'numeric' }) : '');

/** Notes to print, sign and put on the fridge */
export const meetingPdf = ({ year, people, entries, stats, budget, money }: Notes): Uint8Array => {
  const next = year + 1;
  const title = t('Family meeting: {year} review, {next} plan', { year, next });
  const own = entries.filter(entry => entry.year === year);
  const ofKind = (kind: MeetingEntry['kind']) => own.filter(entry => entry.kind === kind && entry.text);
  const byDate = (a: MeetingEntry, b: MeetingEntry) => (a.date || '9999').localeCompare(b.date || '9999');
  const pdf = new PdfSheet(title);

  const meeting = own.find(entry => entry.kind === 'meeting');
  pdf.paragraph([
    meeting?.date ? `${longDate(meeting.date)}${meeting.time ? `, ${meeting.time}` : ''}${meeting.text ? `, ${meeting.text}` : ''}` : '',
    people.length ? t('With {names}', { names: joinText(...people) }) : '',
  ].filter(Boolean).join('\n'));

  const summary = own.find(entry => entry.kind === 'summary')?.text;
  if (summary) {
    pdf.heading(t('Our {year}', { year }));
    pdf.y += 8;
    pdf.paragraph(summary, { size: 10, gray: 0.1 });
  }

  QUESTIONS.forEach(({ id, label }) => {
    const list = people.flatMap(person => own.filter(entry => entry.id === answerId(year, id, person) && entry.text));
    if (!list.length) return;
    pdf.heading(label(year));
    list.forEach(entry => pdf.row([{ text: entry.person, width: 100, bold: true }, { text: entry.text, x: 116, width: 370 }]));
  });

  if (stats.total) {
    pdf.heading(t('{year} in numbers', { year }));
    stats.rows.forEach(row => pdf.row([{ text: row.label }, { text: money(row.now), align: 'right' }]));
    pdf.row([{ text: t('Family bills and subscriptions'), bold: true }, { text: money(stats.rows.reduce((sum, row) => sum + row.now, 0)), align: 'right', bold: true }], true);
  }

  const lastGoals = entries.filter(entry => entry.kind === 'goal' && entry.year === year - 1);
  if (lastGoals.length) {
    pdf.heading(t('Our {year} goals', { year }));
    lastGoals.forEach(goal => pdf.row([{ text: goal.text, width: 380 }, { text: t(STATUSES[goal.status]), align: 'right', bold: true }]));
  }

  const goals = ofKind('goal').sort(byDate);
  if (goals.length) {
    pdf.heading(t('Goals for {year}', { year: next }));
    goals.forEach(goal => pdf.row([
      { text: goal.note ? `${goal.text} (${t('First step: {step}', { step: goal.note })})` : goal.text, width: 300 },
      { text: tName(goal.person || EVERYONE), x: 316, width: 90 }, { text: shortDate(goal.date), align: 'right' },
    ]));
  }

  if (budget.length) {
    pdf.heading(t('Money for {year}', { year: next }));
    budget.forEach(row => pdf.row([{ text: row.label, width: 300 }, { text: money(row.plan ?? row.last), align: 'right' }]));
    pdf.row([{ text: t('Whole year'), bold: true }, { text: money(budgetTotal(budget)), align: 'right', bold: true }], true);
  }

  const dates = ofKind('date').sort(byDate);
  if (dates.length) {
    pdf.heading(t('Dates to keep free'));
    dates.forEach(entry => pdf.row([{ text: shortDate(entry.date), bold: true }, { text: entry.text, x: 116, width: 260 }, { text: tName(entry.person || EVERYONE), align: 'right' }]));
  }

  const agreements = ofKind('agreement');
  if (agreements.length) {
    pdf.heading(t('What we agree on'));
    agreements.forEach(entry => pdf.row([{ text: entry.text, width: 370 }, { text: tName(entry.person || EVERYONE), align: 'right' }]));
  }

  if (people.length) {
    const rows = Math.ceil(people.length / 3);
    pdf.room(40 + rows * 46);
    pdf.heading(t('Signed'));
    people.forEach((name, i) => {
      const x = PdfSheet.LEFT + (i % 3) * 170;
      const y = pdf.y + Math.floor(i / 3) * 46 + 34;
      pdf.line(x, y, x + 150, y, 0.6);
      pdf.text(x, y + 11, name, { size: 8, gray: 0.35 });
    });
  }

  pdf.footer(`FamilyHub, ${title}`);
  return pdf.toBytes(title);
};
