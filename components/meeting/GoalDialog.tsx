import React, { useState } from 'react';
import { MeetingEntry } from '../../types';
import { AREAS } from '../../services/meeting/model';
import Modal from '../Modal';
import { PersonSelect } from './shared';
import { t } from '../../services/i18n';

interface GoalDialogProps {
  goal: MeetingEntry | null; // null keeps it closed
  isNew: boolean;
  people: string[];
  onSave: (goal: MeetingEntry) => void;
  onRemove: (id: string) => void;
  onClose: () => void;
}

const Fields: React.FC<GoalDialogProps & { goal: MeetingEntry }> = ({ goal, isNew, people, onSave, onRemove, onClose }) => {
  const [draft, setDraft] = useState(goal);
  const planYear = goal.year + 1;
  const label = 'block text-sm font-medium text-slate-700 mb-1';
  const field = 'w-full glass-field rounded-xl p-3 text-sm';

  return (
    <form
      onSubmit={event => { event.preventDefault(); onSave({ ...draft, text: draft.text.trim(), note: draft.note.trim() }); onClose(); }}
      className="space-y-4"
    >
      <div>
        <label htmlFor="goal-text" className={label}>{t('Goal')}</label>
        <input id="goal-text" required autoFocus value={draft.text} onChange={event => setDraft({ ...draft, text: event.target.value })} placeholder={t('Eat dinner together three times a week')} className={field} />
        <p className="text-xs text-slate-600 mt-1">{t('Say how much or how often, so you can tell in December whether it worked.')}</p>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label htmlFor="goal-area" className={label}>{t('Area')}</label>
          <select id="goal-area" value={draft.topic} onChange={event => setDraft({ ...draft, topic: event.target.value })} className={field}>
            {AREAS.map(area => <option key={area} value={area}>{t(area)}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="goal-person" className={label}>{t('Who leads it')}</label>
          <PersonSelect id="goal-person" people={people} value={draft.person} onChange={person => setDraft({ ...draft, person })} />
        </div>
      </div>
      <div>
        <label htmlFor="goal-note" className={label}>{t('First step')}</label>
        <input id="goal-note" value={draft.note} onChange={event => setDraft({ ...draft, note: event.target.value })} placeholder={t('Choose the three evenings this Sunday')} className={field} />
      </div>
      <div>
        <label htmlFor="goal-date" className={label}>{t('Finish by (optional)')}</label>
        <input id="goal-date" type="date" min={`${planYear}-01-01`} max={`${planYear}-12-31`} value={draft.date} onChange={event => setDraft({ ...draft, date: event.target.value })} className={field} />
      </div>
      <div className="flex gap-3">
        <button type="submit" disabled={!draft.text.trim()} className="flex-1 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-medium py-3 rounded-xl">{isNew ? t('Add goal') : t('Save goal')}</button>
        {!isNew && <button type="button" onClick={() => { onRemove(goal.id); onClose(); }} className="glass-raised text-red-700 font-medium px-5 rounded-xl">{t('Delete')}</button>}
      </div>
    </form>
  );
};

const GoalDialog: React.FC<GoalDialogProps> = props => (
  <Modal isOpen={props.goal !== null} onClose={props.onClose} title={props.isNew ? t('Add goal') : t('Edit goal')}>
    {props.goal && <Fields {...props} goal={props.goal} />}
  </Modal>
);

export default GoalDialog;
