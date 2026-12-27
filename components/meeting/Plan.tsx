import React, { useState } from 'react';
import { Loader2, Pencil, Plus, Sparkles, Trash2 } from 'lucide-react';
import { MeetingEntry, Subscription } from '../../types';
import { AREAS, EVERYONE, budgetId, createEntry, longDate } from '../../services/meeting/model';
import { BudgetRow, budgetTotal } from '../../services/meeting/stats';
import { MeetingIdeas, suggestIdeas } from '../../services/meeting/assistant';
import { hasAiKey } from '../../services/ai';
import { formatMoney } from '../../services/rates';
import { getCurrencySymbol } from '../../constants';
import { TAX_YEAR_LIST, taxRules } from '../../services/tax/rules';
import AmountInput from '../AmountInput';
import { Answers, Card, PersonSelect, StepProps } from './shared';
import GoalDialog from './GoalDialog';
import { Text, joinText, t, tName, tx } from '../../services/i18n';

interface PlanProps extends StepProps {
  budget: BudgetRow[];
  subscriptions: Subscription[];
}

const EXTRA_COSTS: Text[] = ['Holiday', 'School', 'Insurance', 'Savings', 'Gifts'];
const button = 'flex items-center gap-1 glass-raised hover:bg-white disabled:opacity-50 text-slate-800 text-sm font-medium px-4 rounded-xl';
const chip = 'flex items-center gap-1 glass-inset hover:bg-white/70 rounded-full px-3 py-2 text-xs font-medium text-slate-800 text-left';

/** One line with a person, and a date when it needs one */
const LineForm: React.FC<{ id: string; people: string[]; planYear: number; withDate?: boolean; placeholder: string; onAdd: (line: Pick<MeetingEntry, 'text' | 'person' | 'date'>) => void }> = ({ id, people, planYear, withDate, placeholder, onAdd }) => {
  const empty: Pick<MeetingEntry, 'text' | 'person' | 'date'> = { text: '', person: EVERYONE, date: '' };
  const [line, setLine] = useState(empty);
  return (
    <form
      onSubmit={event => { event.preventDefault(); onAdd({ ...line, text: line.text.trim() }); setLine(empty); }}
      className="flex flex-wrap gap-2 mt-3"
    >
      {withDate && (
        <div className="basis-36 grow sm:grow-0">
          <label htmlFor={`${id}-date`} className="sr-only">{t('Date')}</label>
          <input id={`${id}-date`} type="date" required min={`${planYear}-01-01`} max={`${planYear}-12-31`} value={line.date} onChange={event => setLine({ ...line, date: event.target.value })} className="w-full glass-field rounded-xl p-3 text-sm" />
        </div>
      )}
      <div className="basis-48 grow">
        <label htmlFor={`${id}-text`} className="sr-only">{placeholder}</label>
        <input id={`${id}-text`} required value={line.text} onChange={event => setLine({ ...line, text: event.target.value })} placeholder={placeholder} className="w-full glass-field rounded-xl p-3 text-sm" />
      </div>
      <div className="basis-32 grow sm:grow-0">
        <label htmlFor={`${id}-person`} className="sr-only">{t('Who')}</label>
        <PersonSelect id={`${id}-person`} people={people} value={line.person} onChange={person => setLine({ ...line, person })} />
      </div>
      <button type="submit" disabled={!line.text.trim() || (withDate && !line.date)} className={`${button} py-3`}><Plus size={16} />{' '}{t('Add')}</button>
    </form>
  );
};

const Plan: React.FC<PlanProps> = props => {
  const { year, people, entries, stats, settings, money, budget, subscriptions, onSave, onRemove } = props;
  const next = year + 1;
  const [editing, setEditing] = useState<{ goal: MeetingEntry; isNew: boolean } | null>(null);
  const [cost, setCost] = useState('');
  const [ideas, setIdeas] = useState<MeetingIdeas | null>(null);
  const [status, setStatus] = useState<'idle' | 'loading' | 'failed'>('idle');

  const own = (kind: MeetingEntry['kind']) => entries.filter(entry => entry.year === year && entry.kind === kind);
  const goals = own('goal').sort((a, b) => a.id.localeCompare(b.id));
  const dates = own('date').sort((a, b) => a.date.localeCompare(b.date));
  const agreements = own('agreement').sort((a, b) => a.id.localeCompare(b.id));

  const taxDate = settings.currency === 'MYR' && TAX_YEAR_LIST.includes(year) ? taxRules(year).dueDate : undefined;
  const dateIdeas = [
    ...(taxDate ? [{ text: t('Last day for the income tax return (Form BE)'), date: taxDate }] : []),
    ...subscriptions
      .filter(item => item.category === 'family' && item.cycle === 'yearly' && item.renewalDate.startsWith(`${next}-`))
      .map(item => ({ text: t('{name} renews, {amount}', { name: item.serviceName, amount: formatMoney({ amount: item.cost, currency: item.currency }) }), date: item.renewalDate })),
  ].filter(idea => !dates.some(entry => entry.text === idea.text));

  const setPlan = (topic: string, amount: number | null) => onSave({
    ...(entries.find(entry => entry.id === budgetId(year, topic)) ?? createEntry(year, 'budget', { id: budgetId(year, topic), topic })), amount,
  });
  const addCost = (name: string) => {
    if (name.trim() && !budget.some(row => row.topic === name.trim())) setPlan(name.trim(), null);
    setCost('');
  };
  const total = budgetTotal(budget);

  const getIdeas = async () => {
    setStatus('loading');
    try {
      setIdeas(await suggestIdeas({ settings, year, people, entries, stats }));
      setStatus('idle');
    } catch (error) {
      console.error('Meeting ideas:', error);
      setStatus('failed');
    }
  };

  return (
    <div className="space-y-6">
      <Answers {...props} question="change" />
      <Answers {...props} question="wish" />

      <Card
        title={t('Goals for {year}', { year: next })}
        note={goals.length > 5 ? t('More than five goals are hard to keep. Which ones matter most?') : t('Three to five are enough for a year. Give each one a person who leads it.')}
        action={hasAiKey(settings) && (
          <button onClick={getIdeas} disabled={status === 'loading'} className="flex items-center gap-1.5 text-sm font-medium text-indigo-700 shrink-0">
            {status === 'loading' ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}{' '}{t('Ideas from AI')}
          </button>
        )}
      >
        {status === 'failed' && <p role="alert" className="text-xs font-medium text-red-700 mb-3">{t('The AI did not answer. Check your connection and the AI key in Admin, then try again.')}</p>}
        {ideas && (
          <div className="glass-inset rounded-2xl p-4 mb-4 space-y-3 text-sm text-slate-800">
            {ideas.questions.length > 0 && (
              <div>
                <h4 className="font-bold">{t('To talk about')}</h4>
                <ul className="list-disc pl-5 mt-1 space-y-1">{ideas.questions.map(question => <li key={question}>{question}</li>)}</ul>
              </div>
            )}
            {ideas.goals.length > 0 && (
              <div>
                <h4 className="font-bold">{t('Goals you could set')}</h4>
                <ul className="mt-1 divide-y divide-slate-900/10">
                  {ideas.goals.map(idea => (
                    <li key={idea.text} className="flex items-center justify-between gap-3 py-2">
                      <span>{idea.text}<span className="block text-xs text-slate-600">{joinText(tName(idea.person), idea.note && t('First step: {step}', { step: idea.note }))}</span></span>
                      <button
                        onClick={() => { onSave(createEntry(year, 'goal', idea)); setIdeas({ ...ideas, goals: ideas.goals.filter(other => other !== idea) }); }}
                        className={`${button} py-2 shrink-0`}
                      >
                        <Plus size={16} />{' '}{t('Add')}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {ideas.goals.length + ideas.questions.length === 0 && <p>{t('No ideas this time. Write a few more answers first.')}</p>}
          </div>
        )}
        {goals.length > 0 && (
          <ul className="grid sm:grid-cols-2 gap-3 mb-4">
            {goals.map(goal => (
              <li key={goal.id} className="glass-inset rounded-2xl p-4 flex flex-col">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-bold text-slate-800 break-words min-w-0">{goal.text}</p>
                  <button aria-label={t('Edit {name}', { name: goal.text })} onClick={() => setEditing({ goal, isNew: false })} className="p-1.5 -mt-1 -mr-1 text-slate-600 hover:text-indigo-600"><Pencil size={14} /></button>
                </div>
                {goal.note && <p className="text-xs text-slate-700 mt-1">{t('First step: {step}', { step: goal.note })}</p>}
                <p className="text-xs text-slate-600 mt-auto pt-2">{joinText(tName(goal.topic), tName(goal.person || EVERYONE), goal.date && t('by {date}', { date: longDate(goal.date, { day: 'numeric', month: 'long' }) }))}</p>
              </li>
            ))}
          </ul>
        )}
        <button onClick={() => setEditing({ goal: createEntry(year, 'goal', { topic: AREAS[0], person: EVERYONE }), isNew: true })} className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium px-4 py-2.5 rounded-xl">
          <Plus size={16} />{' '}{t('Add goal')}
        </button>
      </Card>

      <Card title={t('Money for {year}', { year: next })} note={t('Amounts for the whole year. Leave a box empty to keep what you spent in {year}.', { year })}>
        <table className="w-full text-sm tabular-nums">
          <thead>
            <tr className="text-xs text-slate-600">
              <th scope="col" className="text-left font-medium pb-1">{t('Type')}</th><th scope="col" className="text-right font-medium pb-1 px-3">{year}</th>
              <th scope="col" className="text-right font-medium pb-1 w-32">{next}</th>
            </tr>
          </thead>
          <tbody>
            {budget.map(row => {
              const id = `plan-${row.topic}`;
              return (
                <tr key={row.topic} className="border-t border-slate-900/10 text-slate-800">
                  <th scope="row" className="text-left font-normal py-2">
                    <label htmlFor={id} className="break-words">{row.label}</label>
                    {row.last === 0 && <button aria-label={t('Delete {name}', { name: row.label })} onClick={() => onRemove(budgetId(year, row.topic))} className="p-2 align-middle text-slate-600 hover:text-red-600"><Trash2 size={14} /></button>}
                  </th>
                  <td className="text-right py-2 px-3 text-slate-600">{row.last ? money(row.last) : '–'}</td>
                  <td className="py-2"><AmountInput id={id} currency={getCurrencySymbol(settings.currency)} value={row.plan ?? undefined} placeholder={Math.round(row.last).toLocaleString('en-MY')} onChange={amount => setPlan(row.topic, amount ?? null)} /></td>
                </tr>
              );
            })}
            {budget.length > 0 && (
              <tr className="border-t border-slate-900/20 font-bold text-slate-800">
                <th scope="row" className="text-left py-3">{t('Whole year')}</th>
                <td className="text-right py-3 px-3">{money(budget.reduce((sum, row) => sum + row.last, 0))}</td>
                <td className="text-right py-3 pr-3">{money(total)}</td>
              </tr>
            )}
          </tbody>
        </table>
        {total > 0 && <p className="text-sm text-slate-700">{tx('That is about {amount} a month to set aside.', { amount: <strong className="tabular-nums">{money(total / 12)}</strong> })}</p>}
        <div className="flex flex-wrap gap-2 mt-4">
          {EXTRA_COSTS.filter(name => !budget.some(row => row.topic === name)).map(name => <button key={name} onClick={() => addCost(name)} className={chip}><Plus size={14} /> {t(name)}</button>)}
          <form onSubmit={event => { event.preventDefault(); addCost(cost); }} className="flex gap-2">
            <label htmlFor="plan-cost" className="sr-only">{t('Another cost')}</label>
            <input id="plan-cost" value={cost} onChange={event => setCost(event.target.value)} placeholder={t('Another cost')} className="w-36 glass-field rounded-xl px-3 py-2 text-sm" />
            <button type="submit" disabled={!cost.trim()} className={button}><Plus size={16} />{' '}{t('Add')}</button>
          </form>
        </div>
      </Card>

      <Card title={t('Dates to keep free')} note={t('Trips, exams, birthdays and family visits. Put them in the calendar in the last step.')}>
        {dates.length > 0 && (
          <ul className="divide-y divide-slate-900/10">
            {dates.map(entry => (
              <li key={entry.id} className="flex items-center gap-3 py-2 text-sm text-slate-800">
                <span className="w-24 shrink-0 font-bold">{longDate(entry.date, { weekday: 'short', day: 'numeric', month: 'short' })}</span>
                <span className="min-w-0 flex-1 break-words">{entry.text}{entry.person && entry.person !== EVERYONE && <span className="text-slate-600">, {entry.person}</span>}</span>
                <button aria-label={t('Delete {name}', { name: entry.text })} onClick={() => onRemove(entry.id)} className="p-2 text-slate-600 hover:text-red-600"><Trash2 size={16} /></button>
              </li>
            ))}
          </ul>
        )}
        <LineForm id="new-date" people={people} planYear={next} withDate placeholder={t('What is happening')} onAdd={line => onSave(createEntry(year, 'date', line))} />
        {dateIdeas.length > 0 && (
          <div className="flex flex-wrap gap-2 mt-3">
            {dateIdeas.map(idea => (
              <button key={idea.text} onClick={() => onSave(createEntry(year, 'date', { ...idea, person: EVERYONE }))} className={chip}>
                <Plus size={14} className="shrink-0" /> {longDate(idea.date, { day: 'numeric', month: 'long' })}: {idea.text}
              </button>
            ))}
          </div>
        )}
      </Card>

      <Card title={t('What we agree on')} note={t('House rules and who does what, in words everyone understands.')}>
        {agreements.length > 0 && (
          <ul className="divide-y divide-slate-900/10">
            {agreements.map(entry => (
              <li key={entry.id} className="flex items-center gap-3 py-2 text-sm text-slate-800">
                <span className="min-w-0 flex-1 break-words">{entry.text}</span>
                <span className="text-xs font-bold text-slate-700">{tName(entry.person || EVERYONE)}</span>
                <button aria-label={t('Delete {name}', { name: entry.text })} onClick={() => onRemove(entry.id)} className="p-2 text-slate-600 hover:text-red-600"><Trash2 size={16} /></button>
              </li>
            ))}
          </ul>
        )}
        <LineForm id="new-agreement" people={people} planYear={next} placeholder={t('No phones at the dinner table')} onAdd={line => onSave(createEntry(year, 'agreement', line))} />
      </Card>

      <GoalDialog goal={editing?.goal ?? null} isNew={editing?.isNew ?? false} people={people} onSave={onSave} onRemove={onRemove} onClose={() => setEditing(null)} />
    </div>
  );
};

export default Plan;
