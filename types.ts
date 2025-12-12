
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
  ADMIN = 'ADMIN'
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

export type SubscriptionPlan = 'free' | 'monthly' | 'yearly';

export interface UserProfile {
  id: string;
  name: string;
  monthlyIncome: number;
  monthlyExpenseTarget: number;
  language: string;
  subscriptionPlan: SubscriptionPlan;
  subscriptionExpiry?: string;
  isPro: boolean;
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

export interface SystemPrompts {
  financialFamily: string;
  financialPersonal: string;
  counselor: string;
}
