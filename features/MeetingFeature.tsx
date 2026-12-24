import React, { useMemo, useState } from 'react';
import { AppSettings, Bill, Contact, MeetingEntry, Reminder, Subscription, UserProfile } from '../types';
import { AGENDA, createEntry, daysUntil, longDate, meetingId, meetingPeople, meetingYear } from '../services/meeting/model';
import { budgetRows, yearStats } from '../services/meeting/stats';
import { calendarChanges, meetingReminder, planReminders } from '../services/meeting/calendar';
import { getCurrencySymbol } from '../constants';
import Prepare from '../components/meeting/Prepare';
import LookBack from '../components/meeting/LookBack';
import Plan from '../components/meeting/Plan';
import FollowUp from '../components/meeting/FollowUp';

interface MeetingFeatureProps {
  entries: MeetingEntry[];
  onSave: (entry: MeetingEntry) => void;
  onRemove: (id: string) => void;
  bills: Bill[];
  subscriptions: Subscription[];
  reminders: Reminder[];
  contacts: Contact[];
  profile: UserProfile;
  settings: AppSettings;
  currentPropertyId: string;
  onSaveReminder: (reminder: Reminder) => void;
  onRemoveReminder: (id: string) => void;
}

const STEPS = ['Prepare', 'Look back', 'Plan', 'Follow up'] as const;

const MeetingFeature: React.FC<MeetingFeatureProps> = ({
  entries, onSave, onRemove, bills, subscriptions, reminders, contacts, profile, settings, currentPropertyId, onSaveReminder, onRemoveReminder,
}) => {
  const [year, setYear] = useState(meetingYear);
  const [step, setStep] = useState<typeof STEPS[number]>('Prepare');
  const next = year + 1;
  const thisYear = new Date().getFullYear();
  const years = [...new Set([thisYear, thisYear - 1, ...entries.map(entry => entry.year)])].sort((a, b) => b - a);

  const people = useMemo(() => meetingPeople(entries, year, profile, contacts), [entries, year, profile, contacts]);
  const stats = useMemo(() => yearStats(year, settings.currency, bills, subscriptions, reminders, entries), [year, settings.currency, bills, subscriptions, reminders, entries]);
  const budget = useMemo(() => budgetRows(year, stats, entries), [year, stats, entries]);
  const planned = useMemo(() => planReminders(year, entries), [year, entries]);
  const money = (amount: number) => `${getCurrencySymbol(settings.currency)}${Math.round(amount).toLocaleString('en-GB')}`;

  const meeting = entries.find(entry => entry.id === meetingId(year)) ?? createEntry(year, 'meeting', { id: meetingId(year), time: '20:00' });
  const goals = entries.filter(entry => entry.year === year && entry.kind === 'goal' && entry.status !== 'dropped');
  const answeredBy = people.filter(name => entries.some(entry => entry.year === year && entry.kind === 'answer' && entry.person === name && entry.text));
  const daysLeft = meeting.date ? daysUntil(meeting.date) : null;
  const isOver = daysLeft !== null && daysLeft < 0;

  const saveReminder = (item: ReturnType<typeof meetingReminder>) => {
    const existing = reminders.find(reminder => reminder.id === item.id);
    onSaveReminder({ type: 'Family', completed: false, propertyId: currentPropertyId, repeat: 'none', ...existing, ...item });
  };
  const changes = calendarChanges(year, planned, reminders);
  const meetingInCalendar = Boolean(meeting.date) && ![...changes.add, ...changes.update].some(item => item.id === meetingReminder(meeting).id);
  const updateCalendar = () => {
    [...changes.add, ...changes.update].forEach(saveReminder);
    changes.remove.forEach(reminder => onRemoveReminder(reminder.id));
  };

  const shared = { year, people, entries, stats, settings, money, onSave, onRemove };

  return (
    <div className="p-4 pb-24 lg:p-8 max-w-6xl mx-auto">
      <header className="flex justify-between items-center gap-4 mb-6">
        <div>
          <h2 className="text-xl font-bold text-slate-800">Family Meeting</h2>
          <p className="text-sm text-slate-700">Look back on {year}, plan {next}</p>
        </div>
        <div>
          <label htmlFor="meeting-year" className="sr-only">Year to look back on</label>
          <select id="meeting-year" value={year} onChange={event => { setYear(Number(event.target.value)); setStep('Prepare'); }} className="glass-field rounded-xl p-3 text-sm font-bold">
            {years.map(option => <option key={option} value={option}>{option}</option>)}
          </select>
        </div>
      </header>

      <div className="flex flex-col gap-6 lg:grid lg:grid-cols-3 lg:items-start">
        <aside className="lg:col-start-3 lg:row-start-1 lg:sticky lg:top-8 space-y-4">
          <section aria-label="Your meeting" className="glass-tint rounded-3xl p-5">
            {isOver && goals.length > 0 ? (
              <>
                <p className="text-sm">{next} goals done</p>
                <p className="text-3xl font-bold mt-1">{goals.filter(goal => goal.status === 'done').length} of {goals.length}</p>
                <p className="text-sm mt-2">You met on {longDate(meeting.date, { day: 'numeric', month: 'long', year: 'numeric' })}.</p>
              </>
            ) : meeting.date ? (
              <>
                <p className="text-sm">{isOver ? 'You met on' : daysLeft === 0 ? 'Today' : daysLeft === 1 ? 'Tomorrow' : `In ${daysLeft} days`}</p>
                <p className="text-2xl font-bold mt-1">{longDate(meeting.date, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
                <p className="text-sm mt-1">{[meeting.time, meeting.text].filter(Boolean).join(', ')}</p>
              </>
            ) : (
              <>
                <p className="text-2xl font-bold">Pick a date</p>
                <p className="text-sm mt-1">One evening a year to look back together and decide what comes next.</p>
              </>
            )}
            {!isOver && people.length > 0 && (
              <p className="text-sm mt-4 pt-4 border-t border-white/25">
                {answeredBy.length === people.length ? 'Everyone has written their answers.' : `${answeredBy.length} of ${people.length} have written their answers.`}
              </p>
            )}
          </section>
          <section className={`glass rounded-3xl p-5 ${step === 'Prepare' ? '' : 'hidden lg:block'}`}>
            <h3 className="font-bold text-slate-800">One hour together</h3>
            <ol className="mt-3 space-y-2.5 text-sm text-slate-800">
              {AGENDA.map(item => (
                <li key={item.minutes + item.text(year)} className="flex gap-3"><span className="w-12 shrink-0 font-bold tabular-nums">{item.minutes} min</span>{item.text(year)}</li>
              ))}
            </ol>
          </section>
        </aside>

        <div className="lg:col-span-2 lg:row-start-1 min-w-0">
          <div role="tablist" aria-label="Family meeting" className="flex glass-chrome p-1 rounded-2xl mb-6">
            {STEPS.map((name, i) => (
              <button
                key={name}
                role="tab"
                aria-selected={step === name}
                onClick={() => setStep(name)}
                className={`flex-1 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-colors ${step === name ? 'glass-raised text-indigo-600' : 'text-slate-700'}`}
              >
                {i + 1}. {name}
              </button>
            ))}
          </div>
          {/* The key drops half-typed forms when the year changes */}
          <React.Fragment key={year}>
            {step === 'Prepare' && <Prepare {...shared} meeting={meeting} inCalendar={meetingInCalendar} onAddToCalendar={() => saveReminder(meetingReminder(meeting))} />}
            {step === 'Look back' && <LookBack {...shared} />}
            {step === 'Plan' && <Plan {...shared} budget={budget} subscriptions={subscriptions} />}
            {step === 'Follow up' && <FollowUp {...shared} budget={budget} planned={planned} reminders={reminders} onUpdateCalendar={updateCalendar} />}
          </React.Fragment>
        </div>
      </div>
    </div>
  );
};

export default MeetingFeature;
