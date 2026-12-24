import React, { useMemo, useState } from 'react';
import { AppSettings, Bill, Subscription, TaxData, TaxReturn, UserProfile } from '../types';
import { EMPTY_RETURN, autoAmounts, computeTax, formatRM } from '../services/tax/compute';
import { TAX_YEARS, currentTaxYear } from '../services/tax/rules';
import TaxForm from '../components/tax/TaxForm';
import TaxReceipts from '../components/tax/TaxReceipts';
import TaxFiling from '../components/tax/TaxFiling';
import TaxAssistant from '../components/tax/TaxAssistant';
import LhdnInfo from '../components/tax/LhdnInfo';

interface TaxFeatureProps {
  data: TaxData;
  onChange: (data: TaxData) => void;
  bills: Bill[];
  subscriptions: Subscription[];
  profile: UserProfile;
  settings: AppSettings;
  onOpenSettings: () => void;
}

const TABS = [
  { id: 'form', label: 'Form' },
  { id: 'receipts', label: 'Receipts' },
  { id: 'assistant', label: 'Assistant', phoneOnly: true }, // Always visible beside the form on wide screens
  { id: 'file', label: 'Submit' },
  { id: 'lhdn', label: 'LHDN' },
] as const;
type Tab = typeof TABS[number]['id'];

const daysUntil = (date: string) => Math.ceil((new Date(`${date}T23:59:59`).getTime() - Date.now()) / 86_400_000);
const shortDate = (date: string) => new Date(`${date}T00:00:00`).toLocaleDateString('en-MY', { day: 'numeric', month: 'long', year: 'numeric' });

const TaxFeature: React.FC<TaxFeatureProps> = ({ data, onChange, bills, subscriptions, profile, settings, onOpenSettings }) => {
  const [year, setYear] = useState(currentTaxYear);
  const [tab, setTab] = useState<Tab>('form');

  const rules = TAX_YEARS[year];
  const taxReturn: TaxReturn = data.returns[year] ?? EMPTY_RETURN;
  const auto = useMemo(() => autoAmounts(year, taxReturn, bills, profile, settings.currency), [year, taxReturn, bills, profile, settings.currency]);
  const result = useMemo(() => computeTax(rules, taxReturn, auto), [rules, taxReturn, auto]);

  const update = (patch: Partial<TaxReturn>) => onChange({ ...data, returns: { ...data.returns, [year]: { ...taxReturn, ...patch } } });

  const daysLeft = daysUntil(rules.graceDate);
  const isRefund = result.balance < 0;

  return (
    <div className="p-4 pb-24 lg:p-8 max-w-6xl mx-auto">
      <header className="flex justify-between items-center gap-4 mb-6">
        <div>
          <h2 className="text-xl font-bold text-slate-800">Income Tax</h2>
          <p className="text-sm text-slate-700">Malaysia, Form BE for residents</p>
        </div>
        <div>
          <label htmlFor="tax-year" className="sr-only">Year of assessment</label>
          <select id="tax-year" value={year} onChange={event => setYear(Number(event.target.value))} className="glass-field rounded-xl p-3 text-sm font-bold">
            {Object.keys(TAX_YEARS).reverse().map(option => <option key={option} value={option}>YA {option}</option>)}
          </select>
        </div>
      </header>

      <div className="flex flex-col gap-4 lg:grid lg:grid-cols-3 lg:gap-6 lg:items-start">
        {/* On phones the summary, tabs and assistant are stacked in that order;
            `contents` lets them take part in the column directly */}
        <aside className="contents lg:block lg:col-start-3 lg:row-start-1 lg:sticky lg:top-8 lg:space-y-4">
          <section aria-label="Your tax" className="order-1 glass-tint rounded-3xl p-5">
            <p className="text-sm">{isRefund ? 'Estimated refund' : 'Estimated tax to pay'}</p>
            <p className="text-3xl font-bold tabular-nums mt-1">{formatRM(result.balance, true)}</p>
            <dl className="grid grid-cols-2 lg:grid-cols-1 gap-x-6 gap-y-1.5 text-sm mt-4 pt-4 border-t border-white/25">
              {([
                ['Income', result.aggregateIncome], ['Reliefs', result.totalRelief],
                ['Taxable', result.chargeableIncome], ['Tax', result.taxCharged], ['Paid', result.paid],
              ] as const).map(([label, amount]) => (
                <div key={label} className="flex justify-between gap-3"><dt>{label}</dt><dd className="font-bold tabular-nums">{formatRM(amount)}</dd></div>
              ))}
            </dl>
            <p className="text-sm mt-4">
              {daysLeft >= 0
                ? `File by ${shortDate(rules.dueDate)}. Online returns are usually accepted until ${shortDate(rules.graceDate)}, in ${daysLeft} days.`
                : `Filing closed on ${shortDate(rules.graceDate)}. If you have not filed, do it now to limit the penalty.`}
            </p>
          </section>
          <div className={`order-3 ${tab === 'assistant' ? '' : 'hidden lg:block'}`}>
            <TaxAssistant
              key={year}
              rules={rules} taxReturn={taxReturn} result={result} auto={auto}
              bills={bills} subscriptions={subscriptions} settings={settings}
              onChange={update} onOpenSettings={onOpenSettings}
            />
          </div>
        </aside>

        <div className="order-2 lg:col-span-2 lg:row-start-1 min-w-0">
          <div role="tablist" aria-label="Income tax" className={`flex glass-chrome p-1 rounded-2xl ${tab === 'assistant' ? 'lg:mb-6' : 'mb-6'}`}>
            {TABS.map(item => (
              <button
                key={item.id}
                role="tab"
                aria-selected={tab === item.id}
                onClick={() => setTab(item.id)}
                className={`flex-1 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-colors ${'phoneOnly' in item ? 'lg:hidden' : ''} ${tab === item.id ? 'glass-raised text-indigo-600' : 'text-slate-700'}`}
              >
                {item.label}
              </button>
            ))}
          </div>
          {tab === 'form' && <TaxForm key={year} rules={rules} taxReturn={taxReturn} result={result} auto={auto} onChange={update} />}
          {tab === 'receipts' && <TaxReceipts rules={rules} taxReturn={taxReturn} auto={auto} onChange={update} />}
          {tab === 'file' && <TaxFiling sheet={{ data, rules, taxReturn, result, auto }} onChangeDetails={patch => onChange({ ...data, ...patch })} />}
          {tab === 'lhdn' && <LhdnInfo rules={rules} />}
        </div>
      </div>
    </div>
  );
};

export default TaxFeature;
