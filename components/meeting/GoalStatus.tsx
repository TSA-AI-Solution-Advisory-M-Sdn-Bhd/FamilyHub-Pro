import React from 'react';
import { MeetingEntry } from '../../types';
import { STATUSES } from '../../services/meeting/model';

const ACTIVE: Record<MeetingEntry['status'], string> = {
  open: 'glass-raised text-slate-800', partly: 'bg-amber-100 text-amber-900', done: 'bg-emerald-700 text-white', dropped: 'bg-slate-600 text-white',
};

/** Not yet, partly, done or dropped */
const GoalStatus: React.FC<{ goal: MeetingEntry; onChange: (status: MeetingEntry['status']) => void }> = ({ goal, onChange }) => (
  <div role="group" aria-label={`Result of ${goal.text}`} className="glass-inset rounded-xl p-1 flex shrink-0 w-fit">
    {(Object.keys(STATUSES) as MeetingEntry['status'][]).map(status => (
      <button
        key={status}
        aria-pressed={goal.status === status}
        onClick={() => onChange(status)}
        className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${goal.status === status ? ACTIVE[status] : 'text-slate-700 hover:bg-white/50'}`}
      >
        {STATUSES[status]}
      </button>
    ))}
  </div>
);

export default GoalStatus;
