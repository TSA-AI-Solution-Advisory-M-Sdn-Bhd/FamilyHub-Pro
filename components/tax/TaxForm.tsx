import React from 'react';
import { TaxAssessment, TaxReturn } from '../../types';
import { AutoAmount, TaxResult, formatRM } from '../../services/tax/compute';
import { ASSESSMENTS } from '../../services/tax/export';
import { CHILDREN, CREDITS, DONATIONS, ReliefGroup, SPOUSE_INCOME, TaxField, TaxYear, halfClaim } from '../../services/tax/rules';
import AmountInput from '../AmountInput';

interface TaxFormProps {
  rules: TaxYear;
  taxReturn: TaxReturn;
  result: TaxResult;
  auto: AutoAmount[];
  onChange: (patch: Partial<TaxReturn>) => void;
}

const Code: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <span className="glass-inset rounded-md px-1.5 py-0.5 text-[11px] font-bold text-slate-700 whitespace-nowrap">{children}</span>
);

const sum = (items: { amount: number }[]) => items.reduce((total, item) => total + item.amount, 0);

const TaxForm: React.FC<TaxFormProps> = ({ rules, taxReturn, result, auto, onChange }) => {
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
    const estimate = field.id === 'employment' ? filled[0] : undefined;

    return (
      <div key={field.id}>
        <div className="flex items-center justify-between gap-3">
          <label htmlFor={inputId} className="text-sm text-slate-800 min-w-0">
            {showCode && <><Code>{field.code}</Code>{' '}</>}{field.label}
            {field.limit && <span className="text-slate-600"> (up to {formatRM(field.limit)})</span>}
          </label>
          <AmountInput
            id={inputId}
            whole={field.kind === 'count'}
            value={values[field.id]}
            onChange={value => setValue(field.id, value)}
            placeholder={estimate ? estimate.amount.toLocaleString('en-MY') : '0'}
          />
        </div>
        {field.help && <p className="text-xs text-slate-600 mt-1">{field.help}</p>}
        {estimate && <p className="text-xs font-medium text-amber-800 mt-1">Estimated from {estimate.source}. Type the EA form total to replace it.</p>}
        {fromReceipts.length > 0 && (
          <p className="text-xs font-medium text-emerald-800 mt-1">
            + {formatRM(sum(fromReceipts), true)} from {fromReceipts.length} {fromReceipts.length === 1 ? 'receipt' : 'receipts'}
          </p>
        )}
        {!estimate && filled.length > 0 && <p className="text-xs font-medium text-emerald-800 mt-1">+ {formatRM(sum(filled), true)} from paid internet bills</p>}
      </div>
    );
  };

  const renderGroup = (group: ReliefGroup) => {
    const relief = result.reliefs[group.code];
    const fixed = group.fields.every(field => field.kind === 'flag');
    return (
      <section key={group.code} className="glass rounded-2xl p-4 space-y-3 break-inside-avoid mb-4">
        <div>
          <div className="flex items-start justify-between gap-3">
            <h4 className="font-bold text-slate-800 text-sm"><Code>{group.code}</Code> {group.title}</h4>
            <p className="text-xs text-slate-600 whitespace-nowrap tabular-nums pt-0.5">
              <span className="font-bold text-slate-800">{formatRM(relief.claimed)}</span> of {formatRM(relief.cap)}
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

  const childrenAt = rules.reliefs.findIndex(group => group.code === 'G17'); // G16 comes right before

  return (
    <div className="space-y-6">
      <section className="glass rounded-3xl p-5 space-y-4">
        <label htmlFor="tax-assessment" className="block font-bold text-slate-800">Your situation on 31 December {rules.year}</label>
        <select
          id="tax-assessment"
          value={assessment}
          onChange={event => onChange({ assessment: Number(event.target.value) as TaxAssessment })}
          className="w-full glass-field rounded-xl p-3 text-sm font-medium"
        >
          {([5, 3, 4, 1, 2] as TaxAssessment[]).map(code => <option key={code} value={code}>{ASSESSMENTS[code]}</option>)}
        </select>
        {joint && <p className="text-xs text-slate-600">Fill this in for the spouse whose name the joint assessment is in. The other spouse files their own form up to item B10.</p>}
      </section>

      <section className="glass rounded-3xl p-5 space-y-4">
        <h3 className="font-bold text-slate-800">Income in {rules.year}</h3>
        {rules.income.map(field => renderField(field))}
        {joint && SPOUSE_INCOME.map(field => renderField(field))}
      </section>

      <div>
        <h3 className="font-bold text-slate-800 mb-1">Reliefs</h3>
        <p className="text-sm text-slate-700 mb-3">
          Personal relief of {formatRM(rules.selfRelief)} (G1) is already counted. Enter what you spent; the limits are applied for you.
        </p>
        <div className="md:columns-2 gap-4">
          {rules.reliefs.slice(0, childrenAt).map(renderGroup)}
          <section className="glass rounded-2xl p-4 space-y-3 break-inside-avoid mb-4">
            <div className="flex items-start justify-between gap-3">
              <h4 className="font-bold text-slate-800 text-sm"><Code>G16</Code> Unmarried children</h4>
              <p className="text-xs font-bold text-slate-800 tabular-nums pt-0.5">{formatRM(result.reliefs.G16.claimed)}</p>
            </div>
            <p className="text-xs text-slate-600">How many children you claim for. Use “Half” only when you share the claim with someone who is not your current spouse.</p>
            <div className="flex justify-end gap-2 text-xs font-medium text-slate-600" aria-hidden="true">
              <span className="w-16 text-right pr-3">Full</span><span className="w-16 text-right pr-3">Half</span>
            </div>
            {CHILDREN.map(child => (
              <div key={child.id} className="flex items-center justify-between gap-2">
                <span className="text-sm text-slate-800">{child.label} <span className="text-slate-600">({formatRM(child.amount)})</span></span>
                <div className="flex gap-2">
                  {[child.id, halfClaim(child.id)].map((id, i) => (
                    <React.Fragment key={id}>
                      <label htmlFor={`tax-${id}`} className="sr-only">{child.label}, {i ? 'half' : 'full'} claim</label>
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
        <h3 className="font-bold text-slate-800">Tax already paid and rebates</h3>
        {CREDITS.map(field => renderField(field))}
      </section>

      <details className="glass rounded-3xl p-5">
        <summary className="font-bold text-slate-800 cursor-pointer">Donations to approved bodies</summary>
        <div className="space-y-4 mt-4">{DONATIONS.map(field => renderField(field))}</div>
      </details>

      <p className="text-xs text-slate-700 px-1">
        Not covered here: business income (Form B), angel investor and other incentive claims (B7, Part H), income of earlier years (Part J) and exempt foreign income (Part K).
        Enter those directly in e-BE, or ask a licensed tax agent.
      </p>
    </div>
  );
};

export default TaxForm;
