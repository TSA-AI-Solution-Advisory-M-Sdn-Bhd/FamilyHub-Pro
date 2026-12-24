import React, { useState } from 'react';
import { ArrowRight, Check, Loader2, Plus, Sparkles } from 'lucide-react';
import { MeetingEntry } from '../../types';
import { AREAS, EVERYONE, createEntry, summaryId } from '../../services/meeting/model';
import { MONTHS } from '../../services/meeting/stats';
import { draftSummary } from '../../services/meeting/assistant';
import { hasAiKey } from '../../services/ai';
import { Answers, Card, StepProps } from './shared';
import SavedText from './SavedText';
import SpendingChart from './SpendingChart';
import GoalStatus from './GoalStatus';

const LookBack: React.FC<StepProps> = props => {
  const { year, people, entries, stats, settings, money, onSave } = props;
  const [oldGoal, setOldGoal] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'failed'>('idle');
  const next = year + 1;
  const lastGoals = entries.filter(entry => entry.kind === 'goal' && entry.year === year - 1);
  const summary = entries.find(entry => entry.id === summaryId(year)) ?? createEntry(year, 'summary', { id: summaryId(year) });
  const carriedId = (goal: MeetingEntry) => `${year}-goal-from-${goal.id}`;

  const addOldGoal = (event: React.FormEvent) => {
    event.preventDefault();
    if (!oldGoal.trim()) return;
    onSave(createEntry(year - 1, 'goal', { text: oldGoal.trim(), topic: AREAS[AREAS.length - 1], person: EVERYONE }));
    setOldGoal('');
  };

  const draft = async () => {
    if (summary.text && !confirm('Replace the text you have now?')) return;
    setStatus('loading');
    try {
      const text = await draftSummary({ settings, year, people, entries, stats });
      if (!text) throw new Error('Empty summary');
      onSave({ ...summary, text });
      setStatus('idle');
    } catch (error) {
      console.error('Meeting summary:', error);
      setStatus('failed');
    }
  };

  const { compared } = stats;
  const sameMonths = compared && (compared.count === 12 ? 'the whole year before'
    : compared.count === compared.last - compared.first + 1 && compared.count > 1 ? `${MONTHS[compared.first]} to ${MONTHS[compared.last]} ${year - 1}`
      : `the same ${compared.count === 1 ? 'month' : `${compared.count} months`} of ${year - 1}`);
  const hasPlan = stats.rows.some(row => row.planned !== null);
  const hasBefore = stats.totalBefore > 0;

  return (
    <div className="space-y-6">
      <Answers {...props} question="best" />
      <Answers {...props} question="thanks" />

      <Card title={`${year} in numbers`} note="Counted from Bills, Subscriptions and Calendar. Personal bills are left out.">
        {stats.total > 0 ? (
          <div className="space-y-5">
            <p className="text-sm text-slate-800">
              <span className="block text-3xl font-bold tabular-nums">{money(stats.total)}</span>
              in family bills
              {compared && (Math.round(compared.difference) === 0 ? `, the same as ${sameMonths}`
                : `, ${money(Math.abs(compared.difference))} ${compared.difference > 0 ? 'more' : 'less'} than ${sameMonths}${compared.count < 12 ? ', month for month' : ''}`)}
            </p>
            <SpendingChart year={year} months={stats.months} money={money} />
          </div>
        ) : <p className="text-sm text-slate-600">No family bills for {year} in {settings.currency}. Add them on the Bills page, or go through your bank statement together.</p>}

        {stats.rows.length > 0 && (
          <div className="mt-6 overflow-x-auto">
            <table className="w-full text-sm tabular-nums">
              <thead>
                <tr className="text-xs text-slate-600">
                  <th scope="col" className="text-left font-medium pb-1">Type</th>
                  {hasBefore && <th scope="col" className="text-right font-medium pb-1 pl-3">{year - 1}</th>}
                  {hasPlan && <th scope="col" className="text-right font-medium pb-1 pl-3">Planned</th>}
                  <th scope="col" className="text-right font-medium pb-1 pl-3">{year}</th>
                </tr>
              </thead>
              <tbody>
                {stats.rows.map(row => (
                  <tr key={row.topic} className="border-t border-slate-900/10 text-slate-800">
                    <th scope="row" className="text-left font-normal py-2">{row.label}</th>
                    {hasBefore && <td className="text-right py-2 pl-3 text-slate-600">{row.before ? money(row.before) : '–'}</td>}
                    {hasPlan && <td className="text-right py-2 pl-3 text-slate-600">{row.planned === null ? '–' : money(row.planned)}</td>}
                    <td className="text-right py-2 pl-3 font-bold">{money(row.now)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="text-xs text-slate-600 mt-2">
              {[
                stats.rows.some(row => row.topic === 'subscription') && 'Subscriptions are a full year at today’s prices.',
                stats.unpaid > 0 && `${stats.unpaid} ${stats.unpaid === 1 ? 'bill is' : 'bills are'} still unpaid.`,
                stats.otherCurrencies > 0 && `${stats.otherCurrencies} ${stats.otherCurrencies === 1 ? 'bill' : 'bills'} in other currencies not counted.`,
              ].filter(Boolean).join(' ')}
            </p>
          </div>
        )}

        {stats.remindersDone + stats.remindersOpen > 0 && (
          <p className="text-sm text-slate-800 mt-5 pt-5 border-t border-slate-900/10">
            <strong>{stats.remindersDone}</strong> calendar {stats.remindersDone === 1 ? 'item' : 'items'} done
            {stats.reminders.length > 0 && `: ${stats.reminders.map(item => `${item.type} ${item.done}`).join(', ')}`}.
            {stats.remindersOpen > 0 && ` ${stats.remindersOpen} not ticked off.`}
          </p>
        )}
      </Card>

      <Card title={`How did your ${year} goals go?`} note={lastGoals.length ? 'Decide together. Dropping a goal that no longer fits is fine.' : `Goals you plan for ${next} show up here next year. If you had goals for ${year}, add them now.`}>
        {lastGoals.length > 0 && (
          <ul className="divide-y divide-slate-900/10 mb-4">
            {lastGoals.map(goal => {
              const carried = entries.some(entry => entry.id === carriedId(goal));
              return (
                <li key={goal.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div className="min-w-0 flex-1 basis-56">
                    <p className="text-sm font-medium text-slate-800 break-words">{goal.text}</p>
                    <p className="text-xs text-slate-600">{goal.person || EVERYONE}</p>
                  </div>
                  <GoalStatus goal={goal} onChange={status => onSave({ ...goal, status })} />
                  {(goal.status === 'open' || goal.status === 'partly') && (
                    <button
                      disabled={carried}
                      onClick={() => onSave(createEntry(year, 'goal', { id: carriedId(goal), text: goal.text, topic: goal.topic, person: goal.person }))}
                      className="flex items-center gap-1 text-xs font-medium text-indigo-700 disabled:text-emerald-800"
                    >
                      {carried ? <><Check size={14} /> In the {next} plan</> : <>Try again in {next} <ArrowRight size={14} /></>}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        <form onSubmit={addOldGoal} className="flex gap-2">
          <label htmlFor="old-goal" className="sr-only">A goal you had for {year}</label>
          <input id="old-goal" value={oldGoal} onChange={event => setOldGoal(event.target.value)} placeholder={`A goal you had for ${year}`} className="flex-1 min-w-0 glass-field rounded-xl p-3 text-sm" />
          <button type="submit" disabled={!oldGoal.trim()} className="flex items-center gap-1 glass-raised hover:bg-white disabled:opacity-50 text-slate-800 text-sm font-medium px-4 rounded-xl"><Plus size={16} /> Add</button>
        </form>
      </Card>

      <Answers {...props} question="hard" />

      <Card
        title={`Our ${year} in a few lines`}
        note="Something to read again in ten years. It goes at the top of your meeting notes."
        action={hasAiKey(settings) && (
          <button onClick={draft} disabled={status === 'loading'} className="flex items-center gap-1.5 text-sm font-medium text-indigo-700 shrink-0">
            {status === 'loading' ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />} Draft with AI
          </button>
        )}
      >
        <label htmlFor={summary.id} className="sr-only">Our {year} in a few lines</label>
        <SavedText id={summary.id} rows={5} value={summary.text} onSave={text => onSave({ ...summary, text })} />
        {status === 'failed' && <p role="alert" className="text-xs font-medium text-red-700 mt-2">The AI did not answer. Check your connection and the AI key in Admin, then try again.</p>}
        {hasAiKey(settings) && <p className="text-xs text-slate-600 mt-2">Drafting sends your answers, goals and totals to your AI provider. The names of family members are replaced first.</p>}
      </Card>
    </div>
  );
};

export default LookBack;
