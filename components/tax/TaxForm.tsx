import React from 'react';
import { BusinessDetails, TaxAssessment, TaxFormType, TaxReturn } from '../../types';
import { AutoAmount, TaxResult, formatRM } from '../../services/tax/compute';
import { ASSESSMENTS, FORMS } from '../../services/tax/export';
import { ReliefGroup, TaxField, TaxYear, halfClaim } from '../../services/tax/rules';
import AmountInput from '../AmountInput';
import { Text, t, tx } from '../../services/i18n';

interface TaxFormProps {
  rules: TaxYear;
  taxReturn: TaxReturn;
  result: TaxResult;
  auto: AutoAmount[];
  onChange: (patch: Partial<TaxReturn>) => void;
  onOpenProfile: () => void;
}

const EMPTY_BUSINESS: BusinessDetails = { name: '', regNo: '', code: '', activity: '' };
const BUSINESS_DETAILS: [keyof BusinessDetails, string, Text][] = [
  ['name', 'N1', 'Business name'], ['regNo', 'N1a', 'Registration number'], ['activity', 'N2a', 'What the business does'], ['code', 'N2', 'Business code (MSIC)'],
];

const Code: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <span className="glass-inset rounded-md px-1.5 py-0.5 text-[11px] font-bold text-slate-700 whitespace-nowrap">{children}</span>
);

const sum = (items: { amount: number }[]) => items.reduce((total, item) => total + item.amount, 0);

const TaxForm: React.FC<TaxFormProps> = ({ rules, taxReturn, result, auto, onChange, onOpenProfile }) => {
  const { form } = rules;
  const business = taxReturn.business ?? EMPTY_BUSINESS;
  const { values, receipts, assessment } = taxReturn;
  const joint = assessment === 1 || assessment === 2;

  const setValue = (id: string, value: number | undefined) => {
    const next = { ...values };
    if (value === undefined) delete next[id];
    else next[id] = value;
    onChange({ values: next });
  };

  const renderField = (field: TaxField, showCode = true) => {
    const inputId = `tax-${field.id}`;

    if (field.kind === 'flag') {
      return (
        <label key={field.id} htmlFor={inputId} className="flex items-start gap-3 text-sm text-slate-800 cursor-pointer">
          <input
            id={inputId}
            type="checkbox"
            checked={Boolean(values[field.id])}
            onChange={event => setValue(field.id, event.target.checked ? 1 : undefined)}
            className="mt-0.5 w-5 h-5 accent-indigo-600 shrink-0"
          />
          {field.label}
        </label>
      );
    }

    const fromReceipts = receipts.filter(receipt => receipt.field === field.id);
    const filled = auto.filter(item => item.field === field.id);
    const bills = filled.filter(item => item.origin === 'bill');
    const replaceable = filled.filter(item => item.origin !== 'bill'); // Gives way to a typed amount
    const estimates = replaceable.filter(item => item.origin === 'estimate');
    const known = replaceable.filter(item => item.origin !== 'estimate');

    return (
      <div key={field.id}>
        <div className="flex items-center justify-between gap-3">
          <label htmlFor={inputId} className="text-sm text-slate-800 min-w-0">
            {showCode && <><Code>{field.code}</Code>{' '}</>}{field.label}
            {field.limit && <span className="text-slate-600"> {t('(up to {amount})', { amount: formatRM(field.limit) })}</span>}
          </label>
          <AmountInput
            id={inputId}
            whole={field.kind === 'count'}
            value={values[field.id]}
            onChange={value => setValue(field.id, value)}
            placeholder={replaceable.length ? sum(replaceable).toLocaleString('en-MY') : '0'}
          />
        </div>
        {field.help && <p className="text-xs text-slate-600 mt-1">{field.help}</p>}
        {known.length > 0 && (
          <p className="text-xs font-medium text-emerald-800 mt-1">
            {t('{amount} from {source}. Type here to replace it.', {
              amount: field.kind === 'count' ? sum(known) : formatRM(sum(known), true),
              source: known[0].origin === 'record' ? t('your income records') : known[0].source,
            })}
          </p>
        )}
        {estimates.length > 0 && (
          <p className="text-xs font-medium text-amber-800 mt-1">
            {t('{amount} estimated from your monthly income: {source}. Type the real total to replace it.', { amount: formatRM(sum(estimates)), source: estimates.map(item => item.source).join(' + ') })}
          </p>
        )}
        {fromReceipts.length > 0 && (
          <p className="text-xs font-medium text-emerald-800 mt-1">
            {t('+ {amount} from your receipts: {count}', { amount: formatRM(sum(fromReceipts), true), count: fromReceipts.length })}
          </p>
        )}
        {bills.length > 0 && <p className="text-xs font-medium text-emerald-800 mt-1">{t('+ {amount} from paid internet bills', { amount: formatRM(sum(bills), true) })}</p>}
      </div>
    );
  };

  const renderGroup = (group: ReliefGroup) => {
    const relief = result.reliefs[group.id];
    const fixed = group.fields.every(field => field.kind === 'flag');
    return (
      <section key={group.id} className="glass rounded-2xl p-4 space-y-3 break-inside-avoid mb-4">
        <div>
          <div className="flex items-start justify-between gap-3">
            <h4 className="font-bold text-slate-800 text-sm"><Code>{group.code}</Code> {group.title}</h4>
            <p className="text-xs text-slate-600 whitespace-nowrap tabular-nums pt-0.5">
              {tx('{claimed} of {limit}', { claimed: <span className="font-bold text-slate-800">{formatRM(relief.claimed)}</span>, limit: formatRM(relief.cap) })}
            </p>
          </div>
          {!fixed && (
            <div className="h-1.5 glass-inset rounded-full overflow-hidden mt-2" aria-hidden="true">
              <div className="h-full rounded-full bg-indigo-600 transition-all" style={{ width: `${Math.min(100, (relief.claimed / relief.cap) * 100)}%` }} />
            </div>
          )}
          {group.note && <p className="text-xs text-slate-600 mt-2">{group.note}</p>}
        </div>
        {group.fields.map(field => renderField(field, group.fields.length > 1 && field.kind === 'money'))}
      </section>
    );
  };

  const childrenAt = rules.reliefs.findIndex(group => group.id === 'G17'); // Children (G16) come right before

  return (
    <div className="space-y-6">
      <section className="glass rounded-3xl p-5 space-y-4">
        <fieldset>
          <legend className="font-bold text-slate-800 mb-2">{t('Which form')}</legend>
          <div className="grid sm:grid-cols-2 gap-3">
            {(Object.keys(FORMS) as TaxFormType[]).map(option => (
              <label key={option} className={`flex items-start gap-3 rounded-2xl p-3 cursor-pointer ${form === option ? 'glass-raised' : 'glass-inset'}`}>
                <input type="radio" name="tax-form" checked={form === option} onChange={() => onChange({ form: option })} className="mt-0.5 w-5 h-5 accent-indigo-600 shrink-0" />
                <span className="text-sm">
                  <span className="block font-bold text-slate-800">{t('Form {form}', { form: option })}</span>
                  <span className="text-slate-700">
                    {option === 'BE' ? t('Salary, rent, dividends and other income, but no business.') : t('You run a business alone or as a partner. Salary goes in too.')}
                  </span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        <label htmlFor="tax-assessment" className="block font-bold text-slate-800">{t('Your situation on 31 December {year}', { year: rules.year })}</label>
        <select
          id="tax-assessment"
          value={assessment}
          onChange={event => onChange({ assessment: Number(event.target.value) as TaxAssessment })}
          className="w-full glass-field rounded-xl p-3 text-sm font-medium"
        >
          {([5, 3, 4, 1, 2] as TaxAssessment[]).map(code => <option key={code} value={code}>{t(ASSESSMENTS[code])}</option>)}
        </select>
        {joint && <p className="text-xs text-slate-600">{t('Fill this in for the spouse whose name the joint assessment is in. The other spouse files their own form up to total income: item B10 of Form BE, or B21 of Form B.')}</p>}
      </section>

      {form === 'B' && (
        <section className="glass rounded-3xl p-5 space-y-5">
          <div>
            <h3 className="font-bold text-slate-800">{t('Your business in {year}', { year: rules.year })}</h3>
            <p className="text-sm text-slate-700 mt-0.5">
              {t('Fill in the account of your main business. The taxable income is worked out like LHDN’s worksheet HK-1.')}
            </p>
          </div>
          <details className="glass-inset rounded-2xl p-4">
            <summary className="text-sm font-bold text-slate-800 cursor-pointer">{t('Business details')}{business.name && `: ${business.name}`}</summary>
            <div className="grid sm:grid-cols-2 gap-4 mt-3">
              {BUSINESS_DETAILS.map(([key, code, label]) => (
                <div key={key}>
                  <label htmlFor={`tax-business-${key}`} className="block text-sm text-slate-800 mb-1"><Code>{code}</Code> {t(label)}</label>
                  <input
                    id={`tax-business-${key}`}
                    autoComplete="off"
                    value={business[key]}
                    onChange={event => onChange({ business: { ...business, [key]: event.target.value } })}
                    className="w-full glass-field rounded-xl p-2.5 text-sm"
                  />
                </div>
              ))}
            </div>
            <p className="text-xs text-slate-600 mt-3">{t('Only printed on your download. They stay on this device.')}</p>
          </details>
          {rules.business.map(group => (
            <div key={group.title} className="space-y-4 border-t border-slate-900/10 pt-4">
              <div>
                <h4 className="text-sm font-bold text-slate-800">{group.title}</h4>
                {group.note && <p className="text-xs text-slate-600 mt-0.5">{group.note}</p>}
              </div>
              {group.fields.map(field => renderField(field))}
            </div>
          ))}
          <dl className="glass-raised rounded-2xl p-4 text-sm space-y-1.5">
            {result.business.map(line => (
              <div key={line.label} className="flex justify-between gap-4">
                <dt className="text-slate-700">{line.label}</dt>
                <dd className="font-bold text-slate-800 tabular-nums">{line.amount < 0 && '–'}{formatRM(line.amount)}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      <section className="glass rounded-3xl p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
          <h3 className="font-bold text-slate-800">{form === 'B' ? t('Other income in {year}', { year: rules.year }) : t('Income in {year}', { year: rules.year })}</h3>
          <button onClick={onOpenProfile} className="text-sm font-medium text-indigo-700">{t('Add or scan income on My Profile')}</button>
        </div>
        {rules.income.map(field => renderField(field))}
        {joint && rules.spouse.map(field => renderField(field))}
      </section>

      <div>
        <h3 className="font-bold text-slate-800 mb-1">{t('Reliefs')}</h3>
        <p className="text-sm text-slate-700 mb-3">
          {t('Personal relief of {amount} ({item}) is already counted. Enter what you spent; the limits are applied for you.', { amount: formatRM(rules.selfRelief), item: rules.item('G1') })}
        </p>
        <div className="md:columns-2 gap-4">
          {rules.reliefs.slice(0, childrenAt).map(renderGroup)}
          <section className="glass rounded-2xl p-4 space-y-3 break-inside-avoid mb-4">
            <div className="flex items-start justify-between gap-3">
              <h4 className="font-bold text-slate-800 text-sm"><Code>{rules.item('G16')}</Code>{' '}{t('Unmarried children')}</h4>
              <p className="text-xs font-bold text-slate-800 tabular-nums pt-0.5">{formatRM(result.reliefs.G16.claimed)}</p>
            </div>
            <p className="text-xs text-slate-600">{t('How many children you claim for. Use “Half” only when you share the claim with someone who is not your current spouse.')}</p>
            <div className="flex justify-end gap-2 text-xs font-medium text-slate-600" aria-hidden="true">
              <span className="w-16 text-right pr-3">{t('Full')}</span><span className="w-16 text-right pr-3">{t('Half')}</span>
            </div>
            {rules.children.map(child => (
              <div key={child.id} className="flex items-center justify-between gap-2">
                <span className="text-sm text-slate-800">{child.label} <span className="text-slate-600">({formatRM(child.amount)})</span></span>
                <div className="flex gap-2">
                  {[child.id, halfClaim(child.id)].map((id, i) => (
                    <React.Fragment key={id}>
                      <label htmlFor={`tax-${id}`} className="sr-only">{i ? t('{child}, half claim', { child: child.label }) : t('{child}, full claim', { child: child.label })}</label>
                      <AmountInput id={`tax-${id}`} whole value={values[id]} onChange={value => setValue(id, value)} />
                    </React.Fragment>
                  ))}
                </div>
              </div>
            ))}
          </section>
          {rules.reliefs.slice(childrenAt).map(renderGroup)}
        </div>
      </div>

      <section className="glass rounded-3xl p-5 space-y-4">
        <h3 className="font-bold text-slate-800">{t('Tax already paid and rebates')}</h3>
        {rules.credits.map(field => renderField(field))}
      </section>

      <details className="glass rounded-3xl p-5">
        <summary className="font-bold text-slate-800 cursor-pointer">{t('Donations to approved bodies')}</summary>
        <div className="space-y-4 mt-4">{rules.donations.map(field => renderField(field))}</div>
      </details>

      <p className="text-xs text-slate-700 px-1">
        {form === 'B'
          ? t('Not covered here: the balance sheet in Part N, pioneer and other incentive claims (B13, B17, B20, Part J), balancing charges, income of earlier years (Part K) and the details of foreign income (Parts E, F and L).')
          : t('Not covered here: angel investor and other incentive claims (B7, Part H), income of earlier years (Part J) and exempt foreign income (Part K).')}
        {' '}{t('Enter those directly in e-{form}, or ask a licensed tax agent.', { form })}
      </p>
    </div>
  );
};

export default TaxForm;
