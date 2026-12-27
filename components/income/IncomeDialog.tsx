import React, { useEffect, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { IncomeKind, IncomeOrigin, IncomeRecord } from '../../types';
import { INCOME_KINDS, ORIGINS, hasDeductions, originOf } from '../../services/income';
import { fetchTaxRate, formatMoney, inRinggit, needsRate } from '../../services/rates';
import { formatRM } from '../../services/tax/compute';
import { LINKS } from '../../services/tax/rules';
import { Text, formatDate, t } from '../../services/i18n';
import { getCurrencySymbol } from '../../constants';
import Modal from '../Modal';
import AmountInput from '../AmountInput';
import CurrencySelect from '../CurrencySelect';

export interface IncomeDraft {
  record: IncomeRecord;
  isNew: boolean;
  isScan: boolean;
}

interface IncomeDialogProps {
  draft: IncomeDraft;
  /** True while no monthly income is filled in */
  noMonthly: boolean;
  onSave: (record: IncomeRecord, perMonth: number | null) => void;
  onClose: () => void;
}

const SOURCE_LABELS: Record<IncomeKind, Text> = {
  salary: 'Employer', ea: 'Employer', business: 'Business or customer', rent: 'Property or tenant', dividend: 'Company or fund', other: 'Where it comes from',
};
const DEDUCTIONS: [('epf' | 'socso' | 'pcb' | 'zakat'), Text][] = [
  ['epf', 'EPF, your share'], ['socso', 'SOCSO and EIS'], ['pcb', 'Monthly tax (PCB)'], ['zakat', 'Zakat'],
];
const MONTHS = Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0'));

const field = 'w-full glass-field rounded-xl p-3 text-sm';
const caption = 'block text-sm font-medium text-slate-700 mb-1';

const periodName = (period: string) =>
  (period.length === 4 ? period : formatDate(`${period}-01`, { month: 'long', year: 'numeric' }));

/** Where the exchange rate comes from, in words */
const rateSource = ({ currency, period, received, rate }: IncomeRecord): string => {
  if (!rate) return '';
  if (rate.source === 'own') return t('Your own rate.');
  const when = received ? formatDate(rate.day ?? received) : periodName(period);
  if (rate.source === 'market') {
    return t('Bank Negara publishes no rate for {currency}, so this is an average of other central banks for {period}.', { currency, period: when });
  }
  return received ? t('Bank Negara’s rate on {date}.', { date: when }) : t('Average of Bank Negara’s daily rates for {period}.', { period: when });
};

const IncomeDialog: React.FC<IncomeDialogProps> = ({ draft, noMonthly, onSave, onClose }) => {
  const [record, setRecord] = useState(draft.record);
  const [useMonthly, setUseMonthly] = useState(draft.isNew && noMonthly);
  const [lookup, setLookup] = useState<'done' | 'loading' | 'failed'>('done');
  const [attempt, setAttempt] = useState(0);

  const [year, month = ''] = record.period.split('-');
  const thisYear = new Date().getFullYear();
  const years = [...new Set([...Array.from({ length: 5 }, (_, i) => String(thisYear - i)), year])].sort().reverse();
  const symbol = getCurrencySymbol(record.currency);
  const isForeign = record.currency !== 'MYR';
  const origin = isForeign ? originOf(record) : 'malaysia';
  const withDeductions = hasDeductions(record.kind) && origin === 'malaysia';

  const change = (patch: Partial<IncomeRecord>) => setRecord(current => ({ ...current, ...patch }));
  /** A new currency or date needs a new rate. A rate the user typed stays while the currency does. */
  const changeRated = (patch: Partial<IncomeRecord>) =>
    setRecord(current => ({ ...current, rate: current.rate?.source === 'own' && !patch.currency ? current.rate : undefined, ...patch }));
  const changeKind = (kind: IncomeKind) => changeRated({
    kind,
    period: kind === 'ea' ? year : month || kind !== 'salary' ? record.period : `${year}-01`,
  });

  useEffect(() => {
    if (!needsRate(record)) return setLookup('done');
    let isCurrent = true;
    setLookup('loading');
    const timer = window.setTimeout(() => fetchTaxRate(record).then(
      rate => { if (isCurrent) { change({ rate }); setLookup('done'); } },
      error => { console.error(error); if (isCurrent) setLookup('failed'); },
    ), 300);
    return () => { isCurrent = false; window.clearTimeout(timer); };
  }, [record.currency, record.period, record.received, attempt]);

  // A whole year counts as twelve equal months
  const perMonth = Math.round((month ? record.amount : record.amount / 12) * 100) / 100;
  const ringgit = inRinggit(record);

  const save = (event: React.FormEvent) => {
    event.preventDefault();
    if (!record.amount) return;
    onSave({
      ...record,
      source: record.source.trim(),
      ...(withDeductions ? {} : { epf: 0, socso: 0, pcb: 0, zakat: 0 }),
      ...(isForeign ? {} : { origin: undefined, received: undefined, rate: undefined }),
    }, useMonthly && perMonth > 0 ? perMonth : null);
  };

  return (
    <Modal isOpen onClose={onClose} title={draft.isScan ? t('Check what was read') : draft.isNew ? t('Add income') : t('Edit income')}>
      <form onSubmit={save} className="space-y-4">
        {draft.isScan && <p className="text-sm text-slate-700">{t('Compare these figures with your document. Nothing is saved until you press Save.')}</p>}

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="income-kind" className={caption}>{t('Type')}</label>
            <select id="income-kind" value={record.kind} onChange={event => changeKind(event.target.value as IncomeKind)} className={field}>
              {(Object.keys(INCOME_KINDS) as IncomeKind[]).map(kind => <option key={kind} value={kind}>{t(INCOME_KINDS[kind].label)}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="income-currency" className={caption}>{t('Currency')}</label>
            <CurrencySelect id="income-currency" value={record.currency} onChange={currency => changeRated({ currency })} className={field} />
          </div>
        </div>

        <div>
          <label htmlFor="income-source" className={caption}>{t(SOURCE_LABELS[record.kind])}</label>
          <input id="income-source" autoComplete="off" value={record.source} onChange={event => change({ source: event.target.value })} className={field} />
        </div>

        <div className="grid grid-cols-2 gap-4">
          {record.kind !== 'ea' && (
            <div>
              <label htmlFor="income-month" className={caption}>{t('Month')}</label>
              <select id="income-month" value={month} onChange={event => changeRated({ period: event.target.value ? `${year}-${event.target.value}` : year })} className={field}>
                {record.kind !== 'salary' && <option value="">{t('Whole year')}</option>}
                {MONTHS.map(value => <option key={value} value={value}>{formatDate(`2026-${value}-01`, { month: 'long' })}</option>)}
              </select>
            </div>
          )}
          <div>
            <label htmlFor="income-year" className={caption}>{t('Year')}</label>
            <select id="income-year" value={year} onChange={event => changeRated({ period: month ? `${event.target.value}-${month}` : event.target.value })} className={field}>
              {years.map(item => <option key={item} value={item}>{item}</option>)}
            </select>
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <label htmlFor="income-amount" className="text-sm font-medium text-slate-800">{withDeductions ? t('Gross pay, before deductions') : t('Amount')}</label>
            <AmountInput id="income-amount" currency={symbol} value={record.amount || undefined} onChange={amount => change({ amount: amount ?? 0 })} />
          </div>
          {withDeductions && DEDUCTIONS.map(([key, label]) => (
            <div key={key} className="flex items-center justify-between gap-3">
              <label htmlFor={`income-${key}`} className="text-sm text-slate-800">{t(label)}</label>
              <AmountInput id={`income-${key}`} currency={symbol} value={record[key] || undefined} onChange={amount => change({ [key]: amount ?? 0 })} />
            </div>
          ))}
        </div>

        {isForeign && (
          <fieldset className="glass-inset rounded-2xl p-4 space-y-3">
            <legend className="sr-only">{t('For the LHDN form')}</legend>
            <div>
              <label htmlFor="income-origin" className={caption}>{t('Where you earned it')}</label>
              <select id="income-origin" value={origin} onChange={event => change({ origin: event.target.value as IncomeOrigin })} className={field}>
                {(Object.keys(ORIGINS) as IncomeOrigin[]).map(key => <option key={key} value={key}>{t(ORIGINS[key])}</option>)}
              </select>
              <p className="text-xs text-slate-600 mt-1">
                {origin === 'malaysia' && t('Work you do in Malaysia is Malaysian income, even when a customer abroad pays you in another currency.')}
                {origin === 'taxed-abroad' && t('Exempt until 31 December 2036. This also counts when that country asks no tax because of its own tax system, threshold or incentive.')}
                {origin === 'untaxed-abroad' && t('Taxed when you bring the money to Malaysia.')}
                {origin === 'kept-abroad' && t('Not taxed as long as the money stays abroad.')}
              </p>
            </div>

            {origin !== 'kept-abroad' && (
              <>
                <div>
                  <label htmlFor="income-received" className={caption}>{origin === 'malaysia' ? t('Day you were paid (optional)') : t('Day the money came to Malaysia')}</label>
                  <input id="income-received" type="date" value={record.received ?? ''} onChange={event => changeRated({ received: event.target.value || undefined })} className={field} />
                  {origin !== 'malaysia' && !record.received && <p className="text-xs text-slate-600 mt-1">{t('LHDN wants the exchange rate of that day.')}</p>}
                </div>
                <div className="flex items-center justify-between gap-3">
                  <label htmlFor="income-rate" className="text-sm font-medium text-slate-800">{t('Exchange rate for 1 {currency}', { currency: record.currency })}</label>
                  <AmountInput
                    id="income-rate" decimals={8} placeholder={lookup === 'loading' ? '…' : ''} value={record.rate?.value}
                    onChange={value => change({ rate: value ? { value, source: 'own', on: new Date().toLocaleDateString('en-CA') } : undefined })}
                  />
                </div>
                <div className="text-xs text-slate-600 space-y-1">
                  {ringgit !== null && record.amount > 0 && <p className="text-sm font-bold text-slate-800">{t('{amount} for the LHDN form', { amount: formatRM(ringgit, true) })}</p>}
                  {lookup === 'loading' && <p role="status">{t('Looking up the rate…')}</p>}
                  {lookup === 'failed' && !record.rate && <p role="alert" className="font-medium text-amber-800">{t('The rate could not be loaded. Save anyway and the app looks it up later, or type a rate.')}</p>}
                  {record.rate && <p>{rateSource(record)} {t('You can type the rate your bank used.')}</p>}
                  {record.rate?.source === 'own' && (
                    <button type="button" onClick={() => { change({ rate: undefined }); setAttempt(attempt + 1); }} className="font-medium text-indigo-700">{t('Look up the rate again')}</button>
                  )}
                  <a href={LINKS.exchangeRates} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium text-indigo-700 hover:underline">{t('LHDN on exchange rates')} <ExternalLink size={12} /></a>
                </div>
              </>
            )}
          </fieldset>
        )}

        {perMonth > 0 && (
          <label className="flex items-start gap-3 text-sm text-slate-800 cursor-pointer">
            <input type="checkbox" checked={useMonthly} onChange={event => setUseMonthly(event.target.checked)} className="mt-0.5 w-5 h-5 accent-indigo-600 shrink-0" />
            {t('Use {amount} as my monthly income', { amount: formatMoney({ amount: perMonth, currency: record.currency }) })}
          </label>
        )}

        <button type="submit" disabled={!record.amount} className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-medium py-3 rounded-xl">{t('Save')}</button>
      </form>
    </Modal>
  );
};

export default IncomeDialog;
