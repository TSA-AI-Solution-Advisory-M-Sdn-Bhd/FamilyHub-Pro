import { Fragment, ReactNode, createElement, useSyncExternalStore } from 'react';
import type zh from '../locales/zh';

// The English text is the key, so the code stays readable and English needs no
// file of its own. To add a language, add a file to locales/ and a line to
// LANGUAGES and LOADERS: TypeScript reports every text that is missing.
export const LANGUAGES = {
  en: { name: 'English', locale: 'en-MY', forAi: 'English', comma: ', ' },
  zh: { name: '简体中文', locale: 'zh-CN', forAi: 'Simplified Chinese', comma: '，' },
  ms: { name: 'Bahasa Melayu', locale: 'ms-MY', forAi: 'Malay', comma: ', ' },
};
export type Language = keyof typeof LANGUAGES;
export type Text = keyof typeof zh;
type Texts = Partial<Record<Text, string>>;

const LOADERS: Record<Language, () => Promise<Texts>> = {
  en: async () => ({}),
  zh: async () => (await import('../locales/zh')).default,
  ms: async () => (await import('../locales/ms')).default,
};

let language: Language = 'en';
let texts: Texts = {};
let wanted: Language = 'en';
const listeners = new Set<() => void>();

const isLanguage = (code: string): code is Language => code in LANGUAGES;

/** The browser's language when the app has it, otherwise English */
export const browserLanguage = (): Language =>
  navigator.languages.map(code => code.slice(0, 2).toLowerCase()).find(isLanguage) ?? 'en';

export const setLanguage = async (code: string) => {
  const next = isLanguage(code) ? code : 'en';
  wanted = next;
  const loaded = await LOADERS[next]();
  if (wanted !== next) return; // Another language was chosen in the meantime
  [language, texts] = [next, loaded];
  document.documentElement.lang = LANGUAGES[next].locale;
  listeners.forEach(listener => listener());
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
};
/** Renders the component again when the language changes */
export const useLanguage = () => useSyncExternalStore(subscribe, () => language);

const PLACEHOLDER = /\{(\w+)\}/g;

/** The text in the chosen language. {name} is replaced by values.name. */
export const t = (text: Text, values: Record<string, string | number> = {}): string =>
  (texts[text] ?? text).replace(PLACEHOLDER, (whole, name) => String(values[name] ?? whole));

/** Like t(), with elements such as <strong> in place of {name} */
export const tx = (text: Text, values: Record<string, ReactNode>): ReactNode[] =>
  (texts[text] ?? text).split(PLACEHOLDER).map((part, i) => createElement(Fragment, { key: i }, i % 2 ? values[part] : part));

// Saved in English by the app itself, so everyone in the family reads them in their own language
export const SAVED_NAMES: Text[] = [
  'Happy Home (Main)', 'Family Group', 'Welcome to FamilyHub!', 'Joined the family group', 'Admin User', 'Me', 'Finance', 'Bill', 'Family', 'Work', 'Documents',
];

/** For names that are saved in English, such as categories. Anything the user typed comes back unchanged. */
export const tName = (name: string): string => texts[name as Text] ?? name;

/** Joins the parts that are there: "Rent, November 2026" */
export const joinText = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(LANGUAGES[language].comma);

/** For dates */
export const locale = () => LANGUAGES[language].locale;
export const aiLanguage = () => LANGUAGES[language].forAi;

export const formatDate = (date: string | Date, options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long', year: 'numeric' }) =>
  (typeof date === 'string' ? new Date(`${date}T00:00:00`) : date).toLocaleDateString(locale(), options);

export const currencyName = (code: string) => new Intl.DisplayNames([locale()], { type: 'currency' }).of(code) ?? code;
