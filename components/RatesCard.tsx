import React, { useState } from 'react';
import { Loader2, RefreshCw } from 'lucide-react';
import { convert, refreshRates, useRates } from '../services/rates';
import { currencyName, formatDate, locale, t } from '../services/i18n';

const COMMON = ['MYR', 'USD', 'CNY', 'SGD', 'EUR', 'GBP', 'JPY'];

/** Today's exchange rates, where they come from, and a way to load them again */
const RatesCard: React.FC<{ currency: string }> = ({ currency }) => {
  const rates = useRates(true);
  const [status, setStatus] = useState<'idle' | 'loading' | 'failed'>('idle');
  const refresh = () => {
    setStatus('loading');
    refreshRates().then(() => setStatus('idle'), error => { console.error(error); setStatus('failed'); });
  };
  const rows = COMMON.filter(code => code !== currency)
    .map(code => ({ code, value: convert(rates, { amount: 1, currency: code }, currency) }))
    .filter(row => row.value !== null);

  return (
    <div className="glass p-4 rounded-2xl mt-3">
      <div className="flex items-center justify-between gap-3">
        <h4 className="font-bold text-slate-800 text-sm">{t('Exchange rates')}</h4>
        <button onClick={refresh} disabled={status === 'loading'} aria-label={t('Load the latest rates')} className="p-2 text-slate-600 hover:text-indigo-600">
          {status === 'loading' ? <Loader2 size={16} className="animate-spin" /> : <RefreshCw size={16} />}
        </button>
      </div>
      {rows.length > 0 && (
        <dl className="grid sm:grid-cols-2 gap-x-8 text-sm tabular-nums mt-1">
          {rows.map(({ code, value }) => (
            <div key={code} className="flex justify-between gap-4 py-1.5 border-t border-slate-900/10">
              <dt className="text-slate-700">1 {code} <span className="text-xs text-slate-600">{currencyName(code)}</span></dt>
              <dd className="font-bold text-slate-800">{value!.toLocaleString(locale(), { maximumSignificantDigits: 5 })} {currency}</dd>
            </div>
          ))}
        </dl>
      )}
      <p className="text-xs text-slate-600 mt-2">
        {rates && t('Rates of {date}, from central banks through frankfurter.dev.', { date: formatDate(rates.date) })}{' '}
        {t('Only currency codes and dates are sent there, never your amounts.')}
      </p>
      {status === 'failed' && <p role="alert" className="text-xs font-medium text-red-700 mt-1">{t('The rates could not be loaded. The last ones stay in use.')}</p>}
    </div>
  );
};

export default RatesCard;
