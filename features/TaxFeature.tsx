import React, { useMemo, useState } from 'react';
import { AppSettings, Bill, IncomeData, Subscription, TaxData, TaxReturn, UserProfile } from '../types';
import { EMPTY_RETURN, autoAmounts, computeTax, formatRM, incomeNotes } from '../services/tax/compute';
import { TAX_YEAR_LIST, currentTaxYear, taxRules } from '../services/tax/rules';
import { monthlyLines } from '../services/income';
import { useRates } from '../services/rates';
import { Text, formatDate, t, useLanguage } from '../services/i18n';
import TaxForm from '../components/tax/TaxForm';
import TaxReceipts from '../components/tax/TaxReceipts';
import TaxFiling from '../components/tax/TaxFiling';
import TaxAssistant from '../components/tax/TaxAssistant';
import LhdnInfo from '../components/tax/LhdnInfo';
import CpForms from '../components/tax/CpForms';
import { CalendarProps } from '../components/tax/InstalmentParts';

interface TaxFeatureProps extends CalendarProps {
  data: TaxData;
  onChange: (data: TaxData) => void;
  bills: Bill[];
  subscriptions: Subscription[];
  profile: UserProfile;
  settings: AppSettings;
  income: IncomeData;
  onOpenSettings: () => void;
  onOpenProfile: () => void;
}

type Tab = 'form' | 'receipts' | 'assistant' | 'file' | 'cp' | 'lhdn';
const TABS: { id: Tab; label: Text; phoneOnly?: boolean }[] = [
  { id: 'form', label: 'Form' },
  { id: 'receipts', label: 'Receipts' },
  { id: 'assistant', label: 'Assistant', phoneOnly: true }, // Always visible beside the form on wide screens
  { id: 'file', label: 'Submit' },
  { id: 'cp', label: 'CP forms' },
  { id: 'lhdn', label: 'LHDN' },
];

const daysUntil = (date: string) => Math.ceil((new Date(`${date}T23:59:59`).getTime() - Date.now()) / 86_400_000);

const TaxFeature: React.FC<TaxFeatureProps> = ({ data, onChange, bills, subscriptions, profile, settings, income, onOpenSettings, onOpenProfile, ...calendar }) => {
  const [year, setYear] = useState(currentTaxYear);
  const [tab, setTab] = useState<Tab>('form');
  const language = useLanguage();
  const rates = useRates(true);

  // The whole calculation for one year, also used for the CP500 estimate of another year
  const prepare = (option: number) => {
    const taxReturn: TaxReturn = data.returns[option] ?? EMPTY_RETURN;
    const rules = taxRules(option, taxReturn.form);
    const sources = { bills, monthly: monthlyLines(income, profile, settings.currency), rates, income, cp500: data.cp500?.[option] };
    const auto = autoAmounts(option, taxReturn, sources);
    return { rules, taxReturn, auto, result: computeTax(rules, taxReturn, auto, incomeNotes(option, sources)) };
  };
  const { rules, taxReturn, auto, result } = useMemo(() => prepare(year), [year, data, bills, profile, settings.currency, income, rates, language]);

  /** Tax of a year that is left for CP500 once PCB and other deductions are counted */
  const expectedTax = (option: number) => {
    if (!TAX_YEAR_LIST.includes(option)) return null;
    const { result: { aggregateIncome, balance, amounts } } = option === year ? { result } : prepare(option);
    return aggregateIncome > 0 ? Math.max(0, balance + (amounts.cp500 ?? 0)) : null;
  };

  const update = (patch: Partial<TaxReturn>) => onChange({ ...data, returns: { ...data.returns, [year]: { ...taxReturn, ...patch } } });

  const daysLeft = daysUntil(rules.graceDate);
  const isRefund = result.balance < 0;

  return (
    <div className="p-4 pb-24 lg:p-8 max-w-6xl mx-auto">
      <header className="flex justify-between items-center gap-4 mb-6">
        <div>
          <h2 className="text-xl font-bold text-slate-800">{t('Income Tax')}</h2>
          <p className="text-sm text-slate-700">{t('Malaysia, Form {form} for residents', { form: rules.form })}</p>
        </div>
        <div>
          <label htmlFor="tax-year" className="sr-only">{t('Year of assessment')}</label>
          <select id="tax-year" value={year} onChange={event => setYear(Number(event.target.value))} className="glass-field rounded-xl p-3 text-sm font-bold">
            {TAX_YEAR_LIST.map(option => <option key={option} value={option}>{t('YA {option}', { option })}</option>)}
          </select>
        </div>
      </header>

      <div className="flex flex-col gap-4 lg:grid lg:grid-cols-3 lg:gap-6 lg:items-start">
        {/* On phones the summary, tabs and assistant are stacked in that order;
            `contents` lets them take part in the column directly */}
        <aside className="contents lg:block lg:col-start-3 lg:row-start-1 lg:sticky lg:top-8 lg:space-y-4">
          <section aria-label={t('Your tax')} className="order-1 glass-tint rounded-3xl p-5">
            <p className="text-sm">{isRefund ? t('Estimated refund') : t('Estimated tax to pay')}</p>
            <p className="text-3xl font-bold tabular-nums mt-1">{formatRM(result.balance, true)}</p>
            <dl className="grid grid-cols-2 lg:grid-cols-1 gap-x-6 gap-y-1.5 text-sm mt-4 pt-4 border-t border-white/25">
              {([
                ['Income', result.aggregateIncome], ['Reliefs', result.totalRelief],
                ['Taxable', result.chargeableIncome], ['Tax', result.taxCharged], ['Paid', result.paid],
              ] as [Text, number][]).map(([label, amount]) => (
                <div key={label} className="sm:flex justify-between gap-3"><dt>{t(label)}</dt><dd className="font-bold tabular-nums">{formatRM(amount)}</dd></div>
              ))}
            </dl>
            <p className="text-sm mt-4">
              {daysLeft >= 0
                ? t('File by {date}. Online returns are usually accepted until {last}, in {days} days.', { date: formatDate(rules.dueDate), last: formatDate(rules.graceDate), days: daysLeft })
                : t('Filing closed on {date}. If you have not filed, do it now to limit the penalty.', { date: formatDate(rules.graceDate) })}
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
          <div role="tablist" aria-label={t('Income tax')} className={`flex overflow-x-auto no-scrollbar glass-chrome p-1 rounded-2xl ${tab === 'assistant' ? 'lg:mb-6' : 'mb-6'}`}>
            {TABS.map(item => (
              <button
                key={item.id}
                role="tab"
                aria-selected={tab === item.id}
                onClick={() => setTab(item.id)}
                className={`flex-auto px-1.5 py-2.5 whitespace-nowrap rounded-xl text-xs sm:text-sm font-bold transition-colors ${item.phoneOnly ? 'lg:hidden' : ''} ${tab === item.id ? 'glass-raised text-indigo-600' : 'text-slate-700'}`}
              >
                {t(item.label)}
              </button>
            ))}
          </div>
          {tab === 'form' && <TaxForm key={year} rules={rules} taxReturn={taxReturn} result={result} auto={auto} onChange={update} onOpenProfile={onOpenProfile} />}
          {tab === 'receipts' && <TaxReceipts rules={rules} taxReturn={taxReturn} auto={auto} onChange={update} />}
          {tab === 'file' && <TaxFiling sheet={{ data, rules, taxReturn, result, auto }} onChangeDetails={patch => onChange({ ...data, ...patch })} />}
          {tab === 'cp' && (
            <CpForms key={year} data={data} taxYear={year} expectedTax={expectedTax} item={rules.item('B27')} onChange={patch => onChange({ ...data, ...patch })} {...calendar} />
          )}
          {tab === 'lhdn' && <LhdnInfo rules={rules} />}
        </div>
      </div>
    </div>
  );
};

export default TaxFeature;
