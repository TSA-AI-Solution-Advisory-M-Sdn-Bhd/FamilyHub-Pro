import { useEffect, useRef } from 'react';
import { IncomeData, IncomeRecord } from '../types';
import { fetchTaxRate, needsRate } from '../services/rates';
import { useOnline } from './useOnline';

const keyOf = ({ id, currency, period, received }: IncomeRecord) => [id, currency, period, received].join('|');

/** Looks up the exchange rate of income records that have none yet, for example because they were added offline */
export const useIncomeRates = (records: IncomeRecord[], setIncome: React.Dispatch<React.SetStateAction<IncomeData>>) => {
  const online = useOnline();
  const tried = useRef(new Set<string>());

  useEffect(() => {
    if (!online) return tried.current.clear();
    records.filter(record => needsRate(record) && !tried.current.has(keyOf(record))).forEach(async record => {
      const key = keyOf(record);
      tried.current.add(key);
      try {
        const rate = await fetchTaxRate(record);
        setIncome(current => ({
          ...current,
          // The record may have been changed or deleted in the meantime
          records: current.records.map(item => (keyOf(item) === key && needsRate(item) ? { ...item, rate } : item)),
        }));
      } catch (error) {
        console.error(error);
      }
    });
  }, [online, records, setIncome]);
};
