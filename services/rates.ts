// Exchange rates from Frankfurter, a free service that collects the rates
// central banks publish. Requests carry currency codes and dates, never amounts.
import { useEffect, useSyncExternalStore } from 'react';
import { ExchangeRate, IncomeRecord } from '../types';
import { WORLD_CURRENCIES, getCurrencySymbol } from '../constants';
import { loadLocal, saveLocal } from './storage';

const API = 'https://api.frankfurter.dev/v2/rates';
const KEY = 'fh_rates';
const MAX_AGE = 12 * 3_600_000;

/** How much of each currency one ringgit buys */
export interface Rates { date: string; fetchedAt: number; perMyr: Record<string, number> }
interface Row { date: string; quote: string; rate: number }

let rates: Rates | null = loadLocal<Rates | null>(KEY, null);
let loading: Promise<void> | null = null;
const listeners = new Set<() => void>();

const get = async (query: Record<string, string>): Promise<Row[]> => {
  const response = await fetch(`${API}?${new URLSearchParams(query)}`);
  if (!response.ok) throw new Error(`Exchange rates: ${response.status}`);
  return response.json();
};

const load = async () => {
  const quotes = WORLD_CURRENCIES.map(currency => currency.code).filter(code => code !== 'MYR').join(',');
  const rows = await get({ base: 'MYR', quotes });
  const latest = rows.reduce((date, row) => (row.date > date ? row.date : date), '');
  const today = isoDate(new Date());
  rates = {
    date: latest < today ? latest : today, // Some central banks publish the next working day's rate
    fetchedAt: Date.now(),
    perMyr: Object.fromEntries(rows.map(row => [row.quote, row.rate])),
  };
  saveLocal(KEY, rates);
  listeners.forEach(listener => listener());
};

export const refreshRates = () => {
  loading ??= load().finally(() => { loading = null; });
  return loading;
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
};
export const getRates = () => rates;

/** Today's rates. Only fetched when they are needed; offline, the last ones stay in use. */
export const useRates = (needed: boolean) => {
  useEffect(() => {
    if (!needed) return;
    const refresh = () => {
      if (document.visibilityState === 'visible' && navigator.onLine && Date.now() - (rates?.fetchedAt ?? 0) > MAX_AGE) {
        refreshRates().catch(error => console.error(error));
      }
    };
    refresh();
    window.addEventListener('online', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.removeEventListener('online', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [needed]);
  return useSyncExternalStore(subscribe, getRates);
};

export interface Money { amount: number; currency: string }

/** The symbol and the amount, with cents only when there are any */
export const formatMoney = ({ amount, currency }: Money) => {
  const value = Number(amount) || 0;
  return `${getCurrencySymbol(currency)}${value.toLocaleString('en-MY', { minimumFractionDigits: value % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;
};

/** Null without a rate for one of the two */
export const convert = (table: Rates | null, { amount, currency }: Money, to: string): number | null => {
  if (currency === to) return amount;
  const perMyr = (code: string) => (code === 'MYR' ? 1 : table?.perMyr[code]);
  const [from, into] = [perMyr(currency), perMyr(to)];
  return from && into ? amount / from * into : null;
};

/** missing: currencies that are left out of the amount because their rate is not known yet */
export interface Total { amount: number; converted: boolean; missing: string[] }

export const sumIn = (table: Rates | null, items: Money[], to: string): Total => {
  const missing = new Set<string>();
  const amount = items.reduce((sum, item) => {
    const value = convert(table, { ...item, amount: Number(item.amount) || 0 }, to);
    if (value === null) missing.add(item.currency);
    return sum + (value ?? 0);
  }, 0);
  return { amount, converted: items.some(item => item.currency !== to && !missing.has(item.currency)), missing: [...missing] };
};

// --- Rates for the tax return: fixed per income record ---
const isoDate = (date: Date) => date.toLocaleDateString('en-CA'); // YYYY-MM-DD in local time
const daysBefore = (date: string, days: number) => {
  const day = new Date(`${date}T00:00:00`);
  day.setDate(day.getDate() - days);
  return isoDate(day);
};

type RateFor = Pick<IncomeRecord, 'currency' | 'period' | 'received'>;

/** The day the money came in, or else the whole month or year of the income */
const rateDates = ({ period, received }: RateFor): { from: string; to: string } => {
  if (received) return { from: received, to: received };
  const [year, month] = period.split('-').map(Number);
  return month
    ? { from: `${period}-01`, to: isoDate(new Date(year, month, 0)) }
    : { from: `${period}-01-01`, to: `${period}-12-31` };
};

/** True until a rate is set for good: one from before the end of its period can still change */
export const needsRate = (record: RateFor & { rate?: ExchangeRate }, today = isoDate(new Date())) =>
  record.currency !== 'MYR' && (!record.rate || (record.rate.source !== 'own' && record.rate.on < today && record.rate.on <= rateDates(record).to));

/** Ringgit for one unit: the day's rate, or the average of the month or year */
export const fetchTaxRate = async (record: RateFor): Promise<ExchangeRate> => {
  const today = isoDate(new Date());
  const range = rateDates(record);
  const to = range.to < today ? range.to : today;
  const from = range.from < to ? range.from : to;
  // Ten days earlier covers weekends and holidays without a rate
  const query = { base: record.currency, quotes: 'MYR', from: daysBefore(from, 10), to };
  let source: ExchangeRate['source'] = 'bnm';
  const rows = await get({ ...query, providers: 'BNM' }).catch(error => {
    if (!String(error).endsWith('422')) throw error; // 422: Bank Negara does not publish this currency
    source = 'market';
    return get(query);
  });
  if (!rows.length) throw new Error(`No exchange rate for ${record.currency}`);
  const inside = rows.filter(row => row.date >= from);
  const used = inside.length ? inside : rows.slice(-1);
  const average = used.reduce((sum, row) => sum + row.rate, 0) / used.length;
  return { value: Number(average.toPrecision(6)), source, on: today, ...(from === to && { day: used[0].date }) };
};

/** The amount for the tax return, or null while the rate is missing */
export const inRinggit = ({ currency, amount, rate }: Pick<IncomeRecord, 'currency' | 'amount' | 'rate'>): number | null =>
  (currency === 'MYR' ? amount : rate ? Math.round(amount * rate.value * 100) / 100 : null);
