import React from 'react';
import { AppSettings, MeetingEntry } from '../../types';
import { YearStats } from '../../services/meeting/stats';
import { EVERYONE, QUESTIONS, answerId, questionLabel } from '../../services/meeting/model';
import { t, tName } from '../../services/i18n';

/** What every step of the meeting page works with */
export interface StepProps {
  year: number;
  people: string[];
  entries: MeetingEntry[]; // All years: last year's goals are part of the review
  stats: YearStats;
  settings: AppSettings;
  money: (amount: number) => string;
  onSave: (entry: MeetingEntry) => void;
  onRemove: (id: string) => void;
}

export const Card: React.FC<{ title: string; note?: React.ReactNode; action?: React.ReactNode; children?: React.ReactNode }> = ({ title, note, action, children }) => (
  <section className="glass rounded-3xl p-5">
    <div className="flex items-start justify-between gap-4">
      <h3 className="font-bold text-slate-800">{title}</h3>
      {action}
    </div>
    {note && <p className="text-sm text-slate-700 mt-1">{note}</p>}
    {children && <div className="mt-4">{children}</div>}
  </section>
);

export const PersonSelect: React.FC<{ id: string; people: string[]; value: string; onChange: (person: string) => void }> = ({ id, people, value, onChange }) => (
  <select id={id} value={value || EVERYONE} onChange={event => onChange(event.target.value)} className="w-full glass-field rounded-xl p-3 text-sm">
    {[EVERYONE, ...people, ...(value && value !== EVERYONE && !people.includes(value) ? [value] : [])].map(name => <option key={name} value={name}>{tName(name)}</option>)}
  </select>
);

/** What everyone answered to one question */
export const Answers: React.FC<Pick<StepProps, 'year' | 'people' | 'entries'> & { question: typeof QUESTIONS[number]['id'] }> = ({ year, people, entries, question }) => {
  const answers = people.flatMap(person => entries.filter(entry => entry.id === answerId(year, question, person) && entry.text));
  return (
    <Card title={questionLabel(question, year)}>
      {answers.length === 0 ? <p className="text-sm text-slate-600">{t('Nobody has written an answer yet. Ask around the table.')}</p> : (
        <ul className="grid sm:grid-cols-2 gap-3">
          {answers.map(answer => (
            <li key={answer.id} className="glass-inset rounded-2xl p-4">
              <p className="text-sm text-slate-800 whitespace-pre-wrap break-words">{answer.text}</p>
              <p className="text-xs font-bold text-slate-700 mt-2">{answer.person}</p>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
};
