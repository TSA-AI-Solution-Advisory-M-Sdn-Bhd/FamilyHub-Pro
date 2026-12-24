import { Bill, MeetingEntry, Reminder, Subscription } from '../../types';

export const SPENDING_TYPES: Record<string, string> = {
  electricity: 'Electricity', water: 'Water', gas: 'Gas', internet: 'Internet', subscription: 'Subscriptions', other: 'Other bills',
};
export const MONTHS = Array.from({ length: 12 }, (_, i) => new Date(2000, i, 1).toLocaleDateString('en-GB', { month: 'short' }));

export interface SpendingRow { topic: string; label: string; before: number; now: number; planned: number | null }

export interface YearStats {
  months: { now: number; before: number }[];
  rows: SpendingRow[];
  total: number;
  totalBefore: number;
  /** Months with bills in both years. Only these are compared. */
  compared: { count: number; first: number; last: number; difference: number } | null;
  unpaid: number;
  otherCurrencies: number;
  reminders: { type: string; done: number }[];
  remindersDone: number;
  remindersOpen: number;
}

/** What the app already knows about the year. Personal bills and subscriptions stay out of it. */
export const yearStats = (
  year: number, currency: string, bills: Bill[], subscriptions: Subscription[], reminders: Reminder[], entries: MeetingEntry[],
): YearStats => {
  const family = bills.filter(bill => bill.category === 'family');
  const inYear = (date: string, wanted: number) => date?.startsWith(`${wanted}-`);
  // Subscriptions are counted from their own list, at today's price
  const counted = family.filter(bill => bill.currency === currency && bill.type !== 'subscription');
  const amounts = (wanted: number) => counted.filter(bill => inYear(bill.dueDate, wanted))
    .map(bill => ({ type: bill.type as string, month: Number(bill.dueDate.slice(5, 7)) - 1, amount: Number(bill.amount) || 0 }));
  const [now, before] = [amounts(year), amounts(year - 1)];
  const sum = (list: { amount: number }[]) => list.reduce((total, item) => total + item.amount, 0);

  const months = MONTHS.map((_, month) => ({
    now: sum(now.filter(item => item.month === month)), before: sum(before.filter(item => item.month === month)),
  }));
  const shared = months.flatMap((month, i) => (month.now && month.before ? [i] : []));
  const compared = shared.length === 0 ? null : {
    count: shared.length, first: shared[0], last: shared[shared.length - 1],
    difference: shared.reduce((total, i) => total + months[i].now - months[i].before, 0),
  };

  const perYear = sum(subscriptions
    .filter(subscription => subscription.category === 'family' && subscription.currency === currency)
    .map(subscription => ({ amount: (Number(subscription.cost) || 0) * (subscription.cycle === 'monthly' ? 12 : 1) })));
  const plan = new Map(entries.filter(entry => entry.kind === 'budget' && entry.year === year - 1).map(entry => [entry.topic, entry.amount]));
  const rows = Object.entries(SPENDING_TYPES).map(([topic, label]) => ({
    topic, label,
    before: sum(before.filter(item => item.type === topic)),
    now: topic === 'subscription' ? perYear : sum(now.filter(item => item.type === topic)),
    planned: plan.get(topic) ?? null,
  })).filter(row => row.now || row.before || row.planned);

  const past = reminders.filter(reminder => inYear(reminder.date, year) && !reminder.id.startsWith('meeting-'));
  const done = past.filter(reminder => reminder.completed);
  const types = [...new Set(done.map(reminder => reminder.type || 'Other'))];
  return {
    months, rows, compared,
    total: sum(now), totalBefore: sum(before),
    unpaid: family.filter(bill => inYear(bill.dueDate, year) && !bill.isPaid).length,
    otherCurrencies: family.filter(bill => inYear(bill.dueDate, year) && bill.currency !== currency).length,
    reminders: types.map(type => ({ type, done: done.filter(reminder => (reminder.type || 'Other') === type).length })).sort((a, b) => b.done - a.done),
    remindersDone: done.length,
    remindersOpen: past.length - done.length,
  };
};

export interface BudgetRow { topic: string; label: string; last: number; plan: number | null }

/** This year's spending types, then anything the family added by name */
export const budgetRows = (year: number, stats: YearStats, entries: MeetingEntry[]): BudgetRow[] => {
  const plan = entries.filter(entry => entry.kind === 'budget' && entry.year === year);
  const known = stats.rows.filter(row => row.now > 0 || plan.some(entry => entry.topic === row.topic));
  return [
    ...known.map(row => ({ topic: row.topic, label: row.label, last: row.now, plan: plan.find(entry => entry.topic === row.topic)?.amount ?? null })),
    ...plan.filter(entry => !known.some(row => row.topic === entry.topic))
      .map(entry => ({ topic: entry.topic, label: SPENDING_TYPES[entry.topic] ?? entry.topic, last: 0, plan: entry.amount })),
  ];
};
/** Rows without a plan stay at this year's amount */
export const budgetTotal = (rows: BudgetRow[]) => rows.reduce((total, row) => total + (row.plan ?? row.last), 0);
