import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, Loader2, Plus, ScanLine, Target, Trash2, Wallet } from 'lucide-react';
import { AppSettings, IncomeData, IncomeOrigin, IncomeRecord, MonthlyIncome, UserProfile } from '../../types';
import { INCOME_KINDS, ORIGINS, coveredByEa, monthlyLines, monthlyTotals, originOf, scanIncome, targetOf } from '../../services/income';
import { Money, formatMoney, inRinggit, useRates } from '../../services/rates';
import { hasAiKey, readAiFile } from '../../services/ai';
import { formatRM } from '../../services/tax/compute';
import { Text, formatDate, joinText, t } from '../../services/i18n';
import { getCurrencySymbol } from '../../constants';
import AmountInput from '../AmountInput';
import CurrencySelect from '../CurrencySelect';
import Modal from '../Modal';
import RateNote from '../RateNote';
import IncomeDialog, { IncomeDraft } from './IncomeDialog';

interface MoneyCardProps {
  profile: UserProfile;
  settings: AppSettings;
  income: IncomeData;
  onUpdateProfile: (profile: UserProfile) => void;
  onChangeIncome: (income: IncomeData) => void;
  onOpenSettings: () => void;
  onOpenTax: () => void;
}

const SAVE_DELAY = 600;
const SHOWN = 5;

const periodName = (period: string) => (period.length === 4 ? period : formatDate(`${period}-01`, { month: 'long', year: 'numeric' }));

/** Monthly income, expense target and income records, typed or read from a photo */
const MoneyCard: React.FC<MoneyCardProps> = ({ profile, settings, income, onUpdateProfile, onChangeIncome, onOpenSettings, onOpenTax }) => {
  const [draft, setDraft] = useState<IncomeDraft | null>(null);
  const [scannedTarget, setScannedTarget] = useState<Money | null>(null);
  const [isReading, setIsReading] = useState(false);
  const [message, setMessage] = useState<Text | null>(null);
  const [needsKey, setNeedsKey] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const lines = monthlyLines(income, profile, settings.currency);
  const target = targetOf(income, profile, settings.currency);
  const rates = useRates([...lines, target].some(item => item.currency !== settings.currency));
  const totals = monthlyTotals(rates, income, profile, settings.currency);

  // The list stays on this device. Its total goes to the profile, which the family shares,
  // shortly after the last key press, so typing does not send every digit.
  const isPending = useRef(false);
  const timer = useRef<number>();
  const latest = useRef({ profile, onUpdateProfile, totals });
  latest.current = { profile, onUpdateProfile, totals };
  const flush = () => {
    window.clearTimeout(timer.current);
    if (!isPending.current) return;
    isPending.current = false;
    const { profile: current, totals: { income: earned, target: spend } } = latest.current;
    latest.current.onUpdateProfile({
      ...current,
      // Without a rate the total would be too low, so the last one stays
      monthlyIncome: earned.missing.length ? current.monthlyIncome : Math.round(earned.amount * 100) / 100,
      monthlyExpenseTarget: spend.missing.length ? current.monthlyExpenseTarget : Math.round(spend.amount * 100) / 100,
    });
  };
  useEffect(() => {
    window.addEventListener('pagehide', flush);
    return () => { window.removeEventListener('pagehide', flush); flush(); };
  }, []);

  const change = (patch: Partial<IncomeData>) => {
    // From the first change on, both amounts keep the currency they were typed in
    onChangeIncome({ ...income, monthly: lines, target, ...patch });
    isPending.current = true;
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(flush, SAVE_DELAY);
  };
  const changeLine = (id: string, patch: Partial<MonthlyIncome>) =>
    change({ monthly: lines.map(line => (line.id === id ? { ...line, ...patch } : line)) });

  const covered = coveredByEa(income.records);
  const records = [...income.records].sort((a, b) => b.period.localeCompare(a.period) || b.id.localeCompare(a.id));

  const startScan = () => {
    setMessage(null);
    if (!hasAiKey(settings)) setNeedsKey(true);
    else fileRef.current?.click();
  };

  const scan = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = ''; // Allow picking the same file again
    if (!file) return;
    setIsReading(true);
    try {
      const attachment = await readAiFile(file).catch(() => { throw new Error('unreadable'); });
      const found = await scanIncome(settings, attachment);
      if (found.record) setDraft({ record: found.record, isNew: true, isScan: true });
      else if (found.expenseTarget) setScannedTarget(found.expenseTarget);
      else setMessage('No income or budget found in this file. Try a sharper photo of the whole page, or type the amounts.');
    } catch (cause) {
      console.error('Income scan:', cause);
      setMessage((cause as Error).message === 'unreadable'
        ? 'This file could not be opened. Use a photo, or a PDF under 10 MB.'
        : 'The scan did not work. Check your connection and the AI key in Admin, then try again.');
    } finally {
      setIsReading(false);
    }
  };

  const addByHand = () => {
    const today = new Date().toLocaleDateString('en-CA');
    const { kind, currency, origin } = lines[0];
    setDraft({
      isNew: true, isScan: false,
      record: {
        id: `income-${Date.now()}`, kind, currency, origin, source: '', period: today.slice(0, 7),
        amount: 0, epf: 0, socso: 0, pcb: 0, zakat: 0,
      },
    });
  };

  const saveRecord = (record: IncomeRecord, perMonth: number | null) => {
    const isKnown = income.records.some(item => item.id === record.id);
    const list = isKnown ? income.records.map(item => (item.id === record.id ? record : item)) : [...income.records, record];
    if (perMonth === null) {
      onChangeIncome({ ...income, records: list });
    } else {
      // Replaces the same kind of income in the same currency, or an empty line, before adding one
      const kind = record.kind === 'ea' ? 'salary' : record.kind;
      const line = { id: `usual-${Date.now()}`, amount: perMonth, currency: record.currency, kind, origin: record.origin };
      const old = lines.find(item => item.kind === kind && item.currency === record.currency) ?? lines.find(item => !item.amount);
      change({ records: list, monthly: old ? lines.map(item => (item === old ? { ...line, id: old.id } : item)) : [...lines, line] });
    }
    setDraft(null);
  };

  const scanButton = (label: string) => (
    <button onClick={startScan} disabled={isReading} className="flex items-center gap-1.5 text-sm font-medium text-indigo-700 disabled:opacity-50 py-1">
      <ScanLine size={16} /> {label}
    </button>
  );
  const select = 'min-w-0 glass-field rounded-xl px-3 py-3 text-sm font-medium';

  return (
    <>
      <section className="glass rounded-3xl p-5 space-y-5" aria-label={t('Income and target')}>
        <input ref={fileRef} type="file" accept="image/*,application/pdf" className="hidden" aria-label={t('Photo or PDF of your income')} onChange={scan} />

        <div onBlur={flush}>
          <h3 className="flex items-center gap-2 font-bold text-slate-800"><Wallet size={18} /> {t('Monthly income')}</h3>
          <ul className="mt-3 space-y-4 sm:space-y-2">
            {lines.map((line, i) => {
              const number = i + 1;
              return (
                <li key={line.id} className="flex flex-wrap sm:flex-nowrap gap-2">
                  <div className="flex-1 basis-32 sm:basis-36 sm:flex-none sm:w-44">
                    <AmountInput
                      id={`monthly-income-${number}`} large aria-label={t('Amount of income {number}', { number })} currency={getCurrencySymbol(line.currency)}
                      value={line.amount || undefined} onChange={amount => changeLine(line.id, { amount: amount ?? 0 })}
                    />
                  </div>
                  <CurrencySelect
                    short aria-label={t('Currency of income {number}', { number })} value={line.currency} className={`${select} w-24 shrink-0`}
                    onChange={currency => changeLine(line.id, { currency, ...(currency === 'MYR' ? { origin: undefined } : {}) })}
                  />
                  <select
                    aria-label={t('Type of income {number}', { number })} value={line.kind} className={`${select} flex-1 ${line.currency === 'MYR' ? 'basis-32' : 'basis-full sm:basis-32'}`}
                    onChange={event => changeLine(line.id, { kind: event.target.value as MonthlyIncome['kind'] })}
                  >
                    {Object.entries(INCOME_KINDS).map(([kind, { usual }]) => usual && <option key={kind} value={kind}>{t(usual)}</option>)}
                  </select>
                  {line.currency !== 'MYR' && (
                    <select
                      aria-label={t('Where you earn income {number}', { number })} value={originOf(line)} className={`${select} flex-1 basis-44`}
                      onChange={event => changeLine(line.id, { origin: event.target.value as IncomeOrigin })}
                    >
                      {(Object.keys(ORIGINS) as IncomeOrigin[]).map(origin => <option key={origin} value={origin}>{t(ORIGINS[origin])}</option>)}
                    </select>
                  )}
                  {lines.length > 1 && (
                    <button aria-label={t('Delete income {number}', { number })} onClick={() => change({ monthly: lines.filter(item => item.id !== line.id) })} className="p-2 shrink-0 text-slate-600 hover:text-red-600"><Trash2 size={16} /></button>
                  )}
                </li>
              );
            })}
          </ul>
          {(lines.length > 1 || lines[0].currency !== settings.currency) && totals.income.amount > 0 && (
            <p className="text-sm text-slate-700 mt-3" aria-live="polite">
              {t('Together, a month')}{' '}<strong className="text-lg text-slate-800 tabular-nums">{formatMoney({ amount: Math.round(totals.income.amount), currency: settings.currency })}</strong>
            </p>
          )}
          <div className="flex flex-wrap gap-x-5 mt-2">
            <button
              onClick={() => change({ monthly: [...lines, { id: `usual-${Date.now()}`, amount: 0, currency: settings.currency, kind: lines.length ? 'other' : 'salary' }] })}
              className="flex items-center gap-1.5 text-sm font-medium text-indigo-700 py-1"
            >
              <Plus size={16} /> {t('Add another income')}
            </button>
            {scanButton(t('Scan payslip or EA form'))}
          </div>
        </div>

        <div onBlur={flush} className="border-t border-slate-900/10 pt-5">
          <h3 className="flex items-center gap-2 font-bold text-slate-800"><Target size={18} /> {t('Monthly expense target')}</h3>
          <div className="flex flex-wrap items-center gap-2 mt-3">
            <div className="flex-1 basis-32 sm:flex-none sm:w-44">
              <AmountInput
                id="expense-target" large aria-label={t('Monthly expense target')} currency={getCurrencySymbol(target.currency)}
                value={target.amount || undefined} onChange={amount => change({ target: { ...target, amount: amount ?? 0 } })}
              />
            </div>
            <CurrencySelect short aria-label={t('Currency of the target')} value={target.currency} onChange={currency => change({ target: { ...target, currency } })} className={`${select} w-24 shrink-0`} />
            {target.currency !== settings.currency && totals.target.amount > 0 && (
              <span className="text-sm text-slate-700 tabular-nums">{t('About {amount}', { amount: formatMoney({ amount: Math.round(totals.target.amount), currency: settings.currency }) })}</span>
            )}
            <div className="sm:ml-2">{scanButton(t('Scan a budget'))}</div>
          </div>
        </div>

        <div className="text-xs text-slate-600 space-y-1.5">
          <p>{t('Changes save as you type. Enter income before EPF and tax, so it also fits your LHDN form.')} {t('A file you scan goes to your AI provider to be read and is not kept in the app.')}</p>
          <RateNote total={{ amount: 0, converted: totals.income.converted || totals.target.converted, missing: [...new Set([...totals.income.missing, ...totals.target.missing])] }} />
        </div>

        {isReading && <p role="status" className="flex items-center gap-2 text-sm text-slate-700"><Loader2 size={16} className="animate-spin" /> {t('Reading your document…')}</p>}
        {message && <p role="alert" className="text-sm font-medium text-red-700">{t(message)}</p>}
      </section>

      <section className="glass rounded-3xl p-5" aria-label={t('Income records')}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1 basis-60">
            <h3 className="font-bold text-slate-800">{t('Income records')}</h3>
            <p className="text-sm text-slate-700 mt-0.5">{t('Payslips, EA forms, sales, rent and dividends. They fill in your LHDN form and stay on this device.')}</p>
          </div>
          <div className="flex gap-2">
            <button onClick={addByHand} className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium px-4 py-2.5 rounded-xl"><Plus size={16} /> {t('Add')}</button>
            <button onClick={startScan} disabled={isReading} className="flex items-center gap-1.5 glass-raised hover:bg-white disabled:opacity-50 text-slate-800 text-sm font-medium px-4 py-2.5 rounded-xl"><ScanLine size={16} /> {t('Scan')}</button>
          </div>
        </div>

        {records.length > 0 && (
          <ul className="divide-y divide-slate-900/10 mt-3">
            {records.slice(0, showAll ? undefined : SHOWN).map(record => {
              const name = record.source || t(INCOME_KINDS[record.kind].label);
              const isForeign = record.currency !== 'MYR';
              const ringgit = inRinggit(record);
              return (
                <li key={record.id} className="flex items-center gap-2">
                  <button onClick={() => setDraft({ record, isNew: false, isScan: false })} className="flex flex-1 min-w-0 items-center gap-3 py-3 text-left group">
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-medium text-slate-800 truncate group-hover:text-indigo-700">{name}</span>
                      <span className="block text-xs text-slate-600">
                        {joinText(t(INCOME_KINDS[record.kind].label), periodName(record.period), isForeign && t(ORIGINS[originOf(record)]))}
                        {covered.has(record.id) && <span className="block">{t('Not counted twice: the EA form includes it.')}</span>}
                      </span>
                    </span>
                    <span className="text-right tabular-nums">
                      <span className="block text-sm font-bold text-slate-800">{formatMoney(record)}</span>
                      {isForeign && originOf(record) !== 'kept-abroad' && <span className="block text-xs text-slate-600">{ringgit === null ? t('No rate yet') : formatRM(ringgit, true)}</span>}
                    </span>
                  </button>
                  <button
                    aria-label={t('Delete {name}, {period}', { name, period: periodName(record.period) })}
                    onClick={() => onChangeIncome({ ...income, records: income.records.filter(item => item.id !== record.id) })}
                    className="p-2 text-slate-600 hover:text-red-600"
                  >
                    <Trash2 size={16} />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        <div className="flex flex-wrap items-center justify-between gap-3 mt-3">
          {records.length > SHOWN
            ? <button onClick={() => setShowAll(!showAll)} className="text-sm font-medium text-indigo-700">{showAll ? t('Show fewer') : t('Show all {count}', { count: records.length })}</button>
            : <span />}
          <button onClick={onOpenTax} className="flex items-center gap-1.5 text-sm font-medium text-indigo-700">{t('Open my LHDN form')} <ArrowRight size={16} /></button>
        </div>
      </section>

      {draft && <IncomeDialog key={draft.record.id} draft={draft} noMonthly={lines.every(line => !line.amount)} onSave={saveRecord} onClose={() => setDraft(null)} />}

      <Modal isOpen={scannedTarget !== null} onClose={() => setScannedTarget(null)} title={t('Check what was read')}>
        {scannedTarget && (
          <form onSubmit={event => { event.preventDefault(); change({ target: scannedTarget }); setScannedTarget(null); }} className="space-y-4">
            <p className="text-sm text-slate-700">{t('This is the total for one month in your budget. Compare it with your document.')}</p>
            <div className="flex gap-2">
              <AmountInput
                id="scanned-target" large aria-label={t('Monthly expense target')} currency={getCurrencySymbol(scannedTarget.currency)}
                value={scannedTarget.amount || undefined} onChange={amount => setScannedTarget({ ...scannedTarget, amount: amount ?? 0 })}
              />
              <CurrencySelect short aria-label={t('Currency of the target')} value={scannedTarget.currency} onChange={currency => setScannedTarget({ ...scannedTarget, currency })} className={`${select} w-24 shrink-0`} />
            </div>
            <button type="submit" disabled={!scannedTarget.amount} className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-medium py-3 rounded-xl">{t('Use as my target')}</button>
          </form>
        )}
      </Modal>

      <Modal isOpen={needsKey} onClose={() => setNeedsKey(false)} title={t('Scanning needs an AI key')}>
        <div className="space-y-4 text-sm text-slate-700">
          <p>{t('Your AI provider reads the photo or PDF. Google Gemini gives a key for free. The file goes to the provider and is not kept in this app. You can also type everything yourself.')}</p>
          <button onClick={onOpenSettings} className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-3 rounded-xl">{t('Add a key in Admin')}</button>
        </div>
      </Modal>
    </>
  );
};

export default MoneyCard;
