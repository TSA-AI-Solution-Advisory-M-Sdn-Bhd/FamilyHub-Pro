import { MeetingEntry, Reminder } from '../../types';
import { EVERYONE, isoDate } from './model';

/** The last Sunday of a month (1 to 12), moved back by a number of weeks */
const sunday = (year: number, month: number, weeksBack = 0) => {
  const last = new Date(year, month, 0);
  last.setDate(last.getDate() - last.getDay() - weeksBack * 7);
  return isoDate(last);
};

export const checkInDates = (planYear: number) => [3, 6, 9].map(month => sunday(planYear, month));
export const nextMeetingDate = (planYear: number) => sunday(planYear, 12, 2); // Clear of Christmas and New Year

export type PlannedReminder = Pick<Reminder, 'id' | 'title' | 'date' | 'time' | 'person'>;

export const meetingReminder = (meeting: MeetingEntry): PlannedReminder => ({
  id: `meeting-${meeting.id}`, title: `Family meeting${meeting.text.trim() ? `, ${meeting.text.trim()}` : ''}`,
  date: meeting.date, time: meeting.time || '20:00', person: EVERYONE,
});

/** Everything from one meeting that belongs in the calendar */
export const planReminders = (year: number, entries: MeetingEntry[]): PlannedReminder[] => {
  const own = entries.filter(entry => entry.year === year);
  const meeting = own.find(entry => entry.kind === 'meeting' && entry.date);
  const dated = own.filter(entry => entry.date && (entry.kind === 'date' || (entry.kind === 'goal' && entry.status !== 'dropped')));
  return [
    ...(meeting ? [meetingReminder(meeting)] : []),
    ...dated.map(entry => ({
      id: `meeting-${entry.id}`, title: entry.kind === 'goal' ? `Goal: ${entry.text}` : entry.text,
      date: entry.date, time: '09:00', person: entry.person || EVERYONE,
    })),
    ...checkInDates(year + 1).map((date, i) => ({
      id: `meeting-${year}-checkin-${i + 1}`, title: `Family check-in: how are our ${year + 1} goals?`, date, time: '20:00', person: EVERYONE,
    })),
    { id: `meeting-${year}-next`, title: `Family meeting: look back on ${year + 1}`, date: nextMeetingDate(year + 1), time: '20:00', person: EVERYONE },
  ].sort((a, b) => a.date.localeCompare(b.date));
};

/** What has to change in the calendar so that it matches the plan */
export const calendarChanges = (year: number, planned: PlannedReminder[], reminders: Reminder[]) => {
  const current = new Map(reminders.map(reminder => [reminder.id, reminder]));
  const ids = new Set(planned.map(item => item.id));
  return {
    add: planned.filter(item => !current.has(item.id)),
    update: planned.filter(item => {
      const reminder = current.get(item.id);
      return reminder && (['title', 'date', 'time', 'person'] as const).some(key => reminder[key] !== item[key]);
    }),
    // Removed from the plan after it was added. Finished ones stay as a record.
    remove: reminders.filter(reminder => reminder.id.startsWith(`meeting-${year}-`) && !ids.has(reminder.id) && !reminder.completed),
  };
};
