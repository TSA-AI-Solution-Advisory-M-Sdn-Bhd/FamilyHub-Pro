import { Contact, MeetingEntry, MeetingKind, UserProfile } from '../../types';
import { Text, formatDate, t } from '../i18n';

/** Asked to everyone before the meeting */
export const QUESTIONS: { id: string; label: (year: number) => string }[] = [
  { id: 'best', label: year => t('My best moment of {year}', { year }) },
  { id: 'thanks', label: () => t('A thank you to someone at home') },
  { id: 'hard', label: () => t('Something that was hard this year') },
  { id: 'change', label: year => t('One thing we should do differently in {year}', { year: year + 1 }) },
  { id: 'wish', label: year => t('My wish for {year}', { year: year + 1 }) },
];
export const questionLabel = (id: string, year: number) => QUESTIONS.find(question => question.id === id)!.label(year);

export const AGENDA: { minutes: number; text: (year: number) => string }[] = [
  { minutes: 15, text: () => t('Best moments and thank yous. The youngest goes first.') },
  { minutes: 10, text: year => t('{year} in numbers, and the goals you set for it', { year }) },
  { minutes: 10, text: () => t('What was hard, and what to do differently') },
  { minutes: 20, text: year => t('Goals, money and dates for {year}', { year: year + 1 }) },
  { minutes: 5, text: () => t('What you agreed, and when you check in') },
];

// Saved in English, so every family member reads them in their own language
export const AREAS: Text[] = ['Time together', 'Money', 'Home', 'Health', 'Learning', 'Other'];
export const STATUSES: Record<MeetingEntry['status'], Text> = { open: 'Not yet', partly: 'Partly', done: 'Done', dropped: 'Dropped' };
export const EVERYONE: Text = 'Everyone';

/** From October the family looks back on this year. Before that, on the plan made at the last meeting. */
export const meetingYear = (today = new Date()) => (today.getMonth() >= 9 ? today.getFullYear() : today.getFullYear() - 1);

export const createEntry = (year: number, kind: MeetingKind, fields: Partial<MeetingEntry> = {}): MeetingEntry => ({
  id: `${year}-${kind}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
  year, kind, topic: '', text: '', note: '', person: '', date: '', time: '', amount: null, status: 'open',
  ...fields,
});

// Entries that exist once per year have a fixed id, so two devices cannot create the same one twice
export const meetingId = (year: number) => `${year}-meeting`;
export const summaryId = (year: number) => `${year}-summary`;
export const budgetId = (year: number, topic: string) => `${year}-budget-${topic}`;
export const answerId = (year: number, question: string, person: string) => `${year}-answer-${question}-${person}`;
export const memberId = (year: number, person: string) => `${year}-member-${person}`;

/** The profile's owner, invited members and whoever wrote an answer, plus or minus who was changed by hand */
export const meetingPeople = (entries: MeetingEntry[], year: number, profile: UserProfile, contacts: Contact[]) => {
  const members = entries.filter(entry => entry.year === year && entry.kind === 'member');
  const names = [
    ...(profile.name && profile.name !== 'Admin User' ? [profile.name] : []),
    ...contacts.filter(contact => contact.role).map(contact => contact.name), // The group chat has no role
    ...members.map(entry => entry.person),
    // Someone removed from the family later still took part in this meeting
    ...entries.filter(entry => entry.year === year && entry.kind === 'answer' && entry.text).map(entry => entry.person),
  ];
  const left = new Set(members.filter(entry => entry.status === 'dropped').map(entry => entry.person));
  return [...new Set(names)].filter(name => !left.has(name));
};

export const isoDate = (date: Date) => date.toLocaleDateString('en-CA'); // YYYY-MM-DD in local time
export const longDate = (date: string, options: Intl.DateTimeFormatOptions = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) =>
  formatDate(date, options);
/** Whole days from today: 0 today, negative in the past */
export const daysUntil = (date: string) =>
  Math.round((new Date(`${date}T00:00:00`).getTime() - new Date(`${isoDate(new Date())}T00:00:00`).getTime()) / 86_400_000);
