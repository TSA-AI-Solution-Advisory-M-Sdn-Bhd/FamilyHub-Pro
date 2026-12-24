
export enum ViewState {
  HOME = 'HOME',
  CALENDAR = 'CALENDAR',
  INVENTORY = 'INVENTORY',
  BILLS = 'BILLS',
  SUBSCRIPTIONS = 'SUBSCRIPTIONS',
  CHAT = 'CHAT',
  AI_ASSISTANT = 'AI_ASSISTANT',
  PROFILE = 'PROFILE',
  SETTINGS = 'SETTINGS',
  ADMIN = 'ADMIN',
  TAX = 'TAX',
  MEETING = 'MEETING'
}

export interface AppSettings {
  currency: string;
  language: string;
  aiProvider: 'gemini' | 'openai' | 'custom';
  aiApiKey: string;
  aiModel: string; // e.g. 'gemini-2.5-flash', 'gpt-4o'
}

export interface Property {
  id: string;
  name: string;
  address: string;
  imageUrl?: string;
}

export interface Reminder {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  time: string;
  type: string;
  person: string;
  completed: boolean;
  propertyId: string;
  repeat: 'none' | 'daily' | 'weekly' | 'monthly';
}

export interface InventoryItem {
  id: string;
  name: string;
  category: string;
  quantity: number;
  location: string;
  propertyId: string;
  isPrivate: boolean;
  expiryDate?: string;
  imageUrl?: string;
}

export interface Bill {
  id: string;
  category: 'family' | 'personal';
  type: 'electricity' | 'water' | 'gas' | 'internet' | 'subscription' | 'other';
  title?: string;
  amount: number;
  currency: string;
  dueDate: string;
  isPaid: boolean;
  propertyId: string;
  imageUrl?: string;
}

export interface Subscription {
  id: string;
  category: 'family' | 'personal';
  serviceName: string;
  cost: number;
  currency: string;
  cycle: 'monthly' | 'yearly';
  renewalDate: string;
  icon: string;
}

export interface UserProfile {
  id: string;
  name: string;
  monthlyIncome: number;
  monthlyExpenseTarget: number;
  language: string;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  text: string;
  timestamp: number;
  isMe: boolean;
}

export interface Contact {
  id: string;
  name: string;
  email?: string;
  avatar: string;
  lastMessage: string;
  online: boolean;
  role?: 'parent' | 'child' | 'spouse' | 'other';
}

// --- Yearly family meeting ---
export type MeetingKind =
  | 'meeting' // When and where the family meets
  | 'member' // Someone added by hand, or left out (status 'dropped')
  | 'answer' // One person's answer to a question
  | 'summary' // The year in a few lines
  | 'goal'
  | 'date'
  | 'agreement'
  | 'budget'; // Planned spending of one type for the whole year

/** Everything a meeting produces is a list of these, so two phones can edit different lines at once */
export interface MeetingEntry {
  id: string; // Starts with the year
  year: number; // The year looked back on. Plans are for the year after.
  kind: MeetingKind;
  topic: string; // Question, area of life or spending type
  text: string;
  note: string;
  person: string;
  date: string; // YYYY-MM-DD
  time: string;
  amount: number | null;
  status: 'open' | 'partly' | 'done' | 'dropped';
}

// --- Malaysian income tax (kept on this device, never sent to Supabase) ---
/** Item A6 of Form BE */
export type TaxAssessment =
  | 1 // Joint, in the husband's name
  | 2 // Joint, in the wife's name
  | 3 // Separate
  | 4 // Self, spouse has no income
  | 5; // Self: single, divorced or widowed

export interface TaxReceipt {
  id: string;
  field: string; // A field id from services/tax/rules.ts
  description: string;
  amount: number; // MYR
  date: string; // YYYY-MM-DD
}

export interface TaxReturn {
  assessment: TaxAssessment;
  values: Record<string, number>; // Typed amounts, counts and 0/1 answers by field id
  receipts: TaxReceipt[];
  excludedBillIds: string[]; // Internet bills the user chose not to claim
}

export interface TaxData {
  name: string;
  tin: string;
  returns: Record<string, TaxReturn>; // By year of assessment
}
