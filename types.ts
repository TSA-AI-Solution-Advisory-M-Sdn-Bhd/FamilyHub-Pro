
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

// --- Income records (kept on this device, never sent to the database) ---
export type IncomeKind =
  | 'salary' // One payslip
  | 'ea' // The whole year from one employer
  | 'business'
  | 'rent'
  | 'dividend'
  | 'other';

export interface IncomeRecord {
  id: string;
  kind: IncomeKind;
  source: string; // Employer, customer or tenant
  period: string; // YYYY-MM, or YYYY for a whole year
  currency: string;
  amount: number; // Before deductions
  epf: number;
  socso: number; // SOCSO and EIS
  pcb: number;
  zakat: number;
  origin?: IncomeOrigin; // Missing: Malaysia
  received?: string; // YYYY-MM-DD, the day the money came in
  rate?: ExchangeRate; // Only for income that is not in ringgit
}

/** Decides whether Malaysia taxes the income */
export type IncomeOrigin =
  | 'malaysia'
  | 'taxed-abroad' // Earned abroad and taxed there: exempt
  | 'untaxed-abroad' // Earned abroad, not taxed there, brought into Malaysia: taxed
  | 'kept-abroad'; // Earned abroad, money still abroad: not taxed

/** Ringgit for one unit of a currency */
export interface ExchangeRate {
  value: number;
  source: 'bnm' | 'market' | 'own'; // Bank Negara Malaysia, other central banks, or typed
  on: string; // The day it was looked up or typed, YYYY-MM-DD
  day?: string; // Whose rate it is. For money paid on a weekend: the last working day before it
}

/** One usual income a month. Several can be in different currencies. */
export interface MonthlyIncome {
  id: string;
  amount: number;
  currency: string;
  kind: Exclude<IncomeKind, 'ea'>;
  origin?: IncomeOrigin;
}

export interface IncomeData {
  monthly: MonthlyIncome[]; // Their total, in the app's currency, is monthlyIncome on the profile
  target: { amount: number; currency: string } | null; // The expense target as it was typed
  records: IncomeRecord[];
}

// --- Malaysian income tax (kept on this device, never sent to the database) ---
/** Form BE: no business. Form B: has a business. */
export type TaxFormType = 'BE' | 'B';

/** Item A6 of Form BE, A7 of Form B */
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

/** Items N1 to N2a of Form B */
export interface BusinessDetails {
  name: string;
  regNo: string;
  code: string;
  activity: string;
}

export interface TaxReturn {
  form?: TaxFormType; // Missing on returns saved before Form B was added: BE
  business?: BusinessDetails;
  assessment: TaxAssessment;
  values: Record<string, number>; // Typed amounts, counts and 0/1 answers by field id
  receipts: TaxReceipt[];
  excludedBillIds: string[]; // Internet bills the user chose not to claim
}

/** Instalments LHDN sets for people with income other than salary */
export interface Cp500 {
  total: number; // On the CP500 notice
  revisions: { from: number; total: number }[]; // From which instalment (0 to 5) a CP502 counts
  paid: Record<string, number>; // Amount paid, by instalment (0 to 5)
}

/** One year of assessment of a company, LLP, trust or co-operative */
export interface Cp204 {
  id: string;
  name: string;
  kind: 'company' | 'llp' | 'other';
  start: string; // First day of the basis period, YYYY-MM-DD
  months: number; // Length of the basis period
  isNew: boolean; // The first basis period
  smallCompany: boolean; // Meets the conditions for the 15% and 17% bands
  profit: number | null; // Expected chargeable income
  lastEstimate: number | null; // Last year's estimate, after revisions
  estimate: number | null; // Tax estimate sent on CP204
  revisions: { month: 6 | 9 | 11; from: number; total: number }[]; // CP204A
  paid: Record<string, number>; // Amount paid, by instalment, starting at 0
}

export interface TaxData {
  name: string;
  tin: string;
  returns: Record<string, TaxReturn>; // By year of assessment
  cp500?: Record<string, Cp500>; // By year of assessment
  cp204?: Cp204[];
}
