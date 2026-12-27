import React from 'react';
import { CalendarPlus, Check, FileText } from 'lucide-react';
import { Reminder } from '../../types';
import { EVERYONE, longDate } from '../../services/meeting/model';
import { BudgetRow } from '../../services/meeting/stats';
import { PlannedReminder, calendarChanges } from '../../services/reminders';
import { meetingPdf } from '../../services/meeting/export';
import { download } from '../../services/download';
import { Card, StepProps } from './shared';
import GoalStatus from './GoalStatus';
import { joinText, t, tName } from '../../services/i18n';

interface FollowUpProps extends StepProps {
  budget: BudgetRow[];
  planned: PlannedReminder[];
  reminders: Reminder[];
  onUpdateCalendar: () => void;
}

const FollowUp: React.FC<FollowUpProps> = ({ year, people, entries, stats, money, budget, planned, reminders, onSave, onUpdateCalendar }) => {
  const next = year + 1;
  const goals = entries.filter(entry => entry.kind === 'goal' && entry.year === year).sort((a, b) => a.id.localeCompare(b.id));
  const changes = calendarChanges(`meeting-${year}-`, planned, reminders);
  const count = changes.add.length + changes.update.length + changes.remove.length;
  const isNew = changes.add.length === planned.length;

  return (
    <div className="space-y-6">
      <Card title={t('How your {year} goals are going', { year: next })} note={goals.length ? t('Open this at each check-in and update it together.') : t('You have not set any goals yet. Add them under Plan.')}>
        {goals.length > 0 && (
          <ul className="divide-y divide-slate-900/10">
            {goals.map(goal => (
              <li key={goal.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div className="min-w-0 flex-1 basis-56">
                  <p className="text-sm font-medium text-slate-800 break-words">{goal.text}</p>
                  <p className="text-xs text-slate-600">{joinText(tName(goal.person || EVERYONE), goal.date && t('by {date}', { date: longDate(goal.date, { day: 'numeric', month: 'long' }) }))}</p>
                </div>
                <GoalStatus goal={goal} onChange={status => onSave({ ...goal, status })} />
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card title={t('Put the plan in the calendar')} note={t('Goals and dates from your plan, three check-ins and the {year} meeting.', { year: next })}>
        <ul className="divide-y divide-slate-900/10">
          {planned.map(item => (
            <li key={item.id} className="flex items-center gap-3 py-2 text-sm text-slate-800">
              <span className="w-28 shrink-0 font-bold">{longDate(item.date, { day: 'numeric', month: 'short', year: 'numeric' })}</span>
              <span className="min-w-0 flex-1 break-words">{item.title}</span>
              {!changes.add.includes(item) && !changes.update.includes(item) && <Check size={16} className="text-emerald-700 shrink-0" aria-label={t('In the calendar')} />}
            </li>
          ))}
        </ul>
        <button
          onClick={onUpdateCalendar}
          disabled={count === 0}
          className="mt-4 flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-sm font-medium px-4 py-2.5 rounded-xl"
        >
          {count === 0 ? <Check size={16} /> : <CalendarPlus size={16} />}
          {count === 0 ? t('Everything is in the calendar') : isNew ? t('Add {count} to the calendar', { count }) : t('Update the calendar ({count})', { count })}
        </button>
      </Card>

      <Card title={t('Take the notes with you')} note={t('A PDF with your year, the plan and a line for everyone to sign. It fits on the fridge.')}>
        <button
          onClick={() => download(meetingPdf({ year, people, entries, stats, budget, money }) as BlobPart, 'application/pdf', `family-meeting-${year}.pdf`)}
          className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium px-4 py-2.5 rounded-xl"
        >
          <FileText size={16} />{' '}{t('Download PDF')}
        </button>
      </Card>
    </div>
  );
};

export default FollowUp;
