import { Reminder } from '../types';

export type PlannedReminder = Pick<Reminder, 'id' | 'title' | 'date' | 'time' | 'person'>;

/** What has to change in the calendar so that it matches a plan. All ids of the plan start with the prefix. */
export const calendarChanges = (prefix: string, planned: PlannedReminder[], reminders: Reminder[]) => {
  const current = new Map(reminders.map(reminder => [reminder.id, reminder]));
  const ids = new Set(planned.map(item => item.id));
  return {
    add: planned.filter(item => !current.has(item.id)),
    update: planned.filter(item => {
      const reminder = current.get(item.id);
      return reminder && (['title', 'date', 'time', 'person'] as const).some(key => reminder[key] !== item[key]);
    }),
    // Removed from the plan after it was added. Finished ones stay as a record.
    remove: reminders.filter(reminder => reminder.id.startsWith(prefix) && !ids.has(reminder.id) && !reminder.completed),
  };
};
