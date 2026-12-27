import React, { useState } from 'react';
import { CalendarPlus, Check, Plus, X } from 'lucide-react';
import { MeetingEntry } from '../../types';
import { QUESTIONS, answerId, createEntry, meetingId, memberId } from '../../services/meeting/model';
import { Card, StepProps } from './shared';
import SavedText from './SavedText';
import { t } from '../../services/i18n';

interface PrepareProps extends StepProps {
  meeting: MeetingEntry;
  inCalendar: boolean;
  onAddToCalendar: () => void;
}

const Prepare: React.FC<PrepareProps> = ({ year, people, entries, meeting, inCalendar, onSave, onRemove, onAddToCalendar }) => {
  const [chosen, setChosen] = useState('');
  const [newName, setNewName] = useState('');
  const person = people.includes(chosen) ? chosen : people[0];
  const answerOf = (question: string, name: string) => entries.find(entry => entry.id === answerId(year, question, name));
  const answered = (name: string) => QUESTIONS.filter(question => answerOf(question.id, name)?.text).length;

  const addPerson = (event: React.FormEvent) => {
    event.preventDefault();
    const name = newName.trim();
    if (!name) return;
    onSave(createEntry(year, 'member', { id: memberId(year, name), person: name }));
    setNewName('');
    setChosen(name);
  };

  return (
    <div className="space-y-6">
      <Card title={t('Set the date')} note={t('About an hour, when nobody has to rush off. Sunday evening works for many families.')}>
        <div className="grid sm:grid-cols-3 gap-4">
          <div>
            <label htmlFor="meeting-date" className="block text-sm font-medium text-slate-700 mb-1">{t('Date')}</label>
            <input id="meeting-date" type="date" value={meeting.date} onChange={event => onSave({ ...meeting, date: event.target.value })} className="w-full glass-field rounded-xl p-3 text-sm" />
          </div>
          <div>
            <label htmlFor="meeting-time" className="block text-sm font-medium text-slate-700 mb-1">{t('Time')}</label>
            <input id="meeting-time" type="time" value={meeting.time} onChange={event => onSave({ ...meeting, time: event.target.value })} className="w-full glass-field rounded-xl p-3 text-sm" />
          </div>
          <div>
            <label htmlFor="meeting-place" className="block text-sm font-medium text-slate-700 mb-1">{t('Place')}</label>
            <SavedText id="meeting-place" value={meeting.text} placeholder={t('Living room')} onSave={text => onSave({ ...meeting, text })} />
          </div>
        </div>
        <button
          onClick={onAddToCalendar}
          disabled={!meeting.date || inCalendar}
          className="mt-4 flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-sm font-medium px-4 py-2.5 rounded-xl"
        >
          {inCalendar ? <Check size={16} /> : <CalendarPlus size={16} />} {inCalendar ? t('In the calendar') : t('Add to calendar')}
        </button>
      </Card>

      <Card title={t('Who is coming')} note={t('Family members from Admin are already here. Add small children and grandparents too.')}>
        <ul className="flex flex-wrap gap-2">
          {people.map(name => (
            <li key={name} className="flex items-center gap-1 glass-raised rounded-full pl-4 pr-1.5 py-1 text-sm font-medium text-slate-800">
              {name}
              <button aria-label={t('Leave out {name}', { name })} onClick={() => onSave(createEntry(year, 'member', { id: memberId(year, name), person: name, status: 'dropped' }))} className="p-1.5 text-slate-600 hover:text-red-600">
                <X size={14} />
              </button>
            </li>
          ))}
        </ul>
        <form onSubmit={addPerson} className="flex gap-2 mt-3 max-w-sm">
          <label htmlFor="meeting-person" className="sr-only">{t('Name')}</label>
          <input id="meeting-person" value={newName} onChange={event => setNewName(event.target.value)} placeholder={t('Name')} className="flex-1 min-w-0 glass-field rounded-xl p-3 text-sm" />
          <button type="submit" disabled={!newName.trim()} className="flex items-center gap-1 glass-raised hover:bg-white disabled:opacity-50 text-slate-800 text-sm font-medium px-4 rounded-xl"><Plus size={16} />{' '}{t('Add')}</button>
        </form>
      </Card>

      <Card title={t('Everyone writes their own answers')} note={t('Pick your name and fill in what you like. You read them together under Look back. Help small children write theirs.')}>
        {people.length === 0 ? <p className="text-sm text-slate-600">{t('Add the people who are coming first.')}</p> : (
          <>
            <div role="group" aria-label={t('Who is writing')} className="flex flex-wrap gap-2 mb-5">
              {people.map(name => (
                <button
                  key={name}
                  aria-pressed={name === person}
                  onClick={() => setChosen(name)}
                  className={`rounded-xl px-4 py-2 text-sm font-medium text-left transition-colors ${name === person ? 'bg-indigo-600 text-white' : 'glass-raised text-slate-800 hover:bg-white'}`}
                >
                  {name}
                  <span className="block text-xs font-normal">{t('{count} of {total} answered', { count: answered(name), total: QUESTIONS.length })}</span>
                </button>
              ))}
            </div>
            <div className="space-y-4">
              {QUESTIONS.map(question => {
                const id = answerId(year, question.id, person);
                const entry = answerOf(question.id, person);
                return (
                  <div key={id}>
                    <label htmlFor={id} className="block text-sm font-medium text-slate-800 mb-1">{question.label(year)}</label>
                    <SavedText
                      id={id}
                      rows={2}
                      value={entry?.text ?? ''}
                      onSave={text => (text.trim() ? onSave({ ...(entry ?? createEntry(year, 'answer', { id, topic: question.id, person })), text }) : entry && onRemove(id))}
                    />
                  </div>
                );
              })}
            </div>
          </>
        )}
      </Card>
    </div>
  );
};

export default Prepare;
