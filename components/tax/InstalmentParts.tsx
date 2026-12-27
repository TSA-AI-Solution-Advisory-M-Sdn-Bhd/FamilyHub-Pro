import React from 'react';
import { CalendarPlus, Check } from 'lucide-react';
import { Reminder } from '../../types';
import { Instalment } from '../../services/tax/instalments';
import { PlannedReminder, calendarChanges } from '../../services/reminders';
import { formatRM } from '../../services/tax/compute';
import { formatDate, t } from '../../services/i18n';

export const shortDate = (date: string) => formatDate(date, { day: 'numeric', month: 'short', year: 'numeric' });
export const todayIso = () => new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD in local time

export interface CalendarProps {
  reminders: Reminder[];
  currentPropertyId: string;
  onSaveReminder: (reminder: Reminder) => void;
  onRemoveReminder: (id: string) => void;
}

interface ScheduleProps {
  id: string;
  schedule: Instalment[];
  paid: Record<string, number>;
  /** Days after the date before an instalment counts as late */
  graceDays: number;
  onChange: (paid: Record<string, number>) => void;
}

/** The instalments with a box to tick once each is paid */
export const Schedule: React.FC<ScheduleProps> = ({ id, schedule, paid, graceDays, onChange }) => {
  const toggle = (index: number, amount: number) => {
    const next = { ...paid };
    if (next[index] === undefined) next[index] = amount;
    else delete next[index];
    onChange(next);
  };
  const isLate = (due: string) => Date.now() > new Date(`${due}T23:59:59`).getTime() + graceDays * 86_400_000;

  return (
    <ol className="divide-y divide-slate-900/10">
      {schedule.map((item, i) => {
        const isPaid = paid[i] !== undefined;
        const nothing = item.amount === 0 && !isPaid;
        return (
          <li key={item.due}>
            <label htmlFor={`${id}-${i}`} className="flex items-center gap-3 py-2.5 text-sm text-slate-800 cursor-pointer">
              <input id={`${id}-${i}`} type="checkbox" disabled={nothing} checked={isPaid} onChange={() => toggle(i, item.amount)} className="w-5 h-5 accent-indigo-600 shrink-0" />
              <span className="w-5 text-right font-bold text-slate-600 tabular-nums">{i + 1}</span>
              <span className="flex-1 min-w-0">
                {shortDate(item.due)}
                <span className={`block sm:inline sm:ml-2 text-xs ${!isPaid && !nothing && isLate(item.due) ? 'font-medium text-red-700' : 'text-slate-600'}`}>
                  {isPaid ? (paid[i] === item.amount ? t('Paid') : t('Paid {amount}', { amount: formatRM(paid[i], true) })) : nothing ? t('Nothing to pay') : isLate(item.due) ? t('Late') : ''}
                </span>
              </span>
              <span className="font-bold tabular-nums">{formatRM(item.amount, item.amount % 1 !== 0)}</span>
            </label>
          </li>
        );
      })}
    </ol>
  );
};

interface CalendarButtonProps extends CalendarProps {
  prefix: string;
  planned: PlannedReminder[];
}

export const CalendarButton: React.FC<CalendarButtonProps> = ({ prefix, planned, reminders, currentPropertyId, onSaveReminder, onRemoveReminder }) => {
  // Reminders of days gone by stay in the calendar as they are
  const changes = calendarChanges(prefix, planned, reminders.filter(reminder => reminder.date >= todayIso()));
  const count = changes.add.length + changes.update.length + changes.remove.length;
  const update = () => {
    [...changes.add, ...changes.update].forEach(item => {
      const existing = reminders.find(reminder => reminder.id === item.id);
      onSaveReminder({ type: 'Bill', completed: false, propertyId: currentPropertyId, repeat: 'none', ...existing, ...item });
    });
    changes.remove.forEach(reminder => onRemoveReminder(reminder.id));
  };
  return (
    <button onClick={update} disabled={count === 0} className="flex items-center gap-2 glass-raised hover:bg-white disabled:opacity-60 text-slate-800 text-sm font-medium px-4 py-2.5 rounded-xl">
      {count === 0 ? <Check size={16} /> : <CalendarPlus size={16} />}
      {count > 0 ? (changes.add.length === planned.length ? t('Add dates to the calendar') : t('Update the calendar')) : planned.length ? t('Dates are in the calendar') : t('No dates left to add')}
    </button>
  );
};
