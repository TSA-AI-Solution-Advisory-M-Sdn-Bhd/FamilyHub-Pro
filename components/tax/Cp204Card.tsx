import React, { useState } from 'react';
import { FileText, Trash2 } from 'lucide-react';
import { Cp204 } from '../../types';
import {
  CP204_KINDS, companyTax, cp204Deadline, cp204End, cp204Minimum, cp204Needed, cp204Pdf, cp204Prefix, cp204Reminders, cp204ReturnDate, cp204Schedule,
  cp204Year, cp204aWindows, safeEstimate, underestimatePenalty,
} from '../../services/tax/instalments';
import { formatRM } from '../../services/tax/compute';
import { LINKS } from '../../services/tax/rules';
import { download } from '../../services/download';
import AmountInput from '../AmountInput';
import { CalendarButton, CalendarProps, Schedule, shortDate, todayIso } from './InstalmentParts';
import { Text, t, tx } from '../../services/i18n';

interface Cp204CardProps extends CalendarProps {
  company: Cp204;
  onChange: (company: Cp204) => void;
  onDelete: () => void;
}

const field = 'w-full glass-field rounded-xl p-2.5 text-sm';
const caption = 'block text-sm text-slate-800 mb-1';

const Cp204Card: React.FC<Cp204CardProps> = ({ company, onChange, onDelete, ...calendar }) => {
  const id = `cp204-${company.id}`;
  const today = todayIso();
  const name = company.name || t('this company');
  const update = (patch: Partial<Cp204>) => onChange({ ...company, ...patch });
  // Revisions name instalments by number, so a different period would give them another meaning
  const updatePeriod = (patch: Partial<Cp204>) => update({ ...patch, revisions: [], paid: {} });
  const isLocked = company.revisions.length > 0 || Object.keys(company.paid).length > 0;

  const needed = cp204Needed(company);
  const tax = company.profit === null || company.kind === 'other' ? null : companyTax(company.profit, company.smallCompany);
  const minimum = cp204Minimum(company);
  const suggested = tax === null && !minimum ? null : Math.max(minimum, Math.ceil(tax ?? 0));
  const estimate = company.estimate ?? 0;
  const schedule = cp204Schedule(company);
  const total = schedule.reduce((sum, item) => sum + item.amount, 0);
  const paid = Object.values(company.paid).reduce((sum, amount) => sum + amount, 0);
  const current = company.revisions.length ? company.revisions[company.revisions.length - 1].total : estimate;
  const penalty = tax && estimate ? underestimatePenalty(tax, current) : 0;

  const windows = cp204aWindows(company);
  const lastMonth = company.revisions.length ? company.revisions[company.revisions.length - 1].month : 0;
  const open = windows.filter(item => item.month > lastMonth);
  const [month, setMonth] = useState<number>();
  const window = open.find(item => item.month === month) ?? open.find(item => item.closes >= today) ?? open[open.length - 1];
  const [chosenFrom, setChosenFrom] = useState<number>();
  const from = window && (window.from.includes(chosenFrom ?? -1) ? chosenFrom! : window.from[window.from.length - 1]);
  const [newTotal, setNewTotal] = useState<number>();
  const preview = newTotal === undefined || !window || from === undefined ? null
    : cp204Schedule({ ...company, revisions: [...company.revisions, { month: window.month, from, total: newTotal }] });

  const saveRevision = () => {
    if (newTotal === undefined || !window || from === undefined) return;
    update({ revisions: [...company.revisions, { month: window.month, from, total: newTotal }] });
    setNewTotal(undefined);
    setMonth(undefined);
  };

  return (
    <section className="glass rounded-3xl p-5 space-y-5" aria-label={`CP204 ${company.name}`.trim()}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h4 className="font-bold text-slate-800">{company.name || t('New company')}</h4>
          <p className="text-sm text-slate-700">{t('Year of assessment {year}, {start} to {end}', { year: cp204Year(company), start: shortDate(company.start), end: shortDate(cp204End(company)) })}</p>
        </div>
        <button aria-label={t('Delete {name}', { name })} onClick={() => { if (confirm(t('Delete the CP204 estimate of {name}?', { name }))) onDelete(); }} className="p-2 text-slate-600 hover:text-red-600"><Trash2 size={16} /></button>
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor={`${id}-name`} className={caption}>{t('Company name')}</label>
          <input id={`${id}-name`} autoComplete="organization" value={company.name} onChange={event => update({ name: event.target.value })} className={field} />
        </div>
        <div>
          <label htmlFor={`${id}-kind`} className={caption}>{t('Type')}</label>
          <select id={`${id}-kind`} value={company.kind} onChange={event => update({ kind: event.target.value as Cp204['kind'] })} className={field}>
            {Object.entries(CP204_KINDS).map(([kind, label]) => <option key={kind} value={kind}>{t(label)}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor={`${id}-start`} className={caption}>{company.isNew ? t('Business started on') : t('Financial year starts on')}</label>
          <input id={`${id}-start`} type="date" required disabled={isLocked} value={company.start} onChange={event => event.target.value && updatePeriod({ start: event.target.value })} className={`${field} disabled:opacity-60`} />
        </div>
        <div>
          <label htmlFor={`${id}-months`} className={caption}>{t('Length of the financial year')}</label>
          <select id={`${id}-months`} disabled={isLocked} value={company.months} onChange={event => updatePeriod({ months: Number(event.target.value) })} className={`${field} disabled:opacity-60`}>
            {Array.from({ length: 18 }, (_, i) => i + 1).map(count => <option key={count} value={count}>{count === 1 ? t('1 month') : t('{count} months', { count })}</option>)}
          </select>
        </div>
      </div>
      {isLocked && <p className="text-xs text-slate-600 -mt-2">{t('To change the financial year, first undo the paid instalments and CP204A changes.')}</p>}

      <div className="space-y-3">
        <label className="flex items-start gap-3 text-sm text-slate-800 cursor-pointer">
          <input type="checkbox" disabled={isLocked} checked={company.isNew} onChange={event => updatePeriod({ isNew: event.target.checked })} className="mt-0.5 w-5 h-5 accent-indigo-600 shrink-0" />
          {t('This is the first financial year of the business')}
        </label>
        {company.kind !== 'other' && (
          <label className="flex items-start gap-3 text-sm text-slate-800 cursor-pointer">
            <input type="checkbox" checked={company.smallCompany} onChange={event => update({ smallCompany: event.target.checked })} className="mt-0.5 w-5 h-5 accent-indigo-600 shrink-0" />
            <span>
              {t('Small company: 15% and 17% on the first RM600,000')}
              <span className="block text-xs text-slate-600">{t('Resident, capital of RM2.5 million or less at the start of the year, sales of RM50 million or less, and at most 20% foreign owned.')}</span>
            </span>
          </label>
        )}
        {company.isNew && company.smallCompany && company.kind === 'company' && (
          <p className="text-xs font-medium text-emerald-800">
            {t('A new small company may not need CP204 for its first two years of assessment (section 107C(4A)).')}{' '}
            <a href={LINKS.smallCompanies} target="_blank" rel="noreferrer" className="underline">{t('Check the conditions with LHDN')}</a>
          </p>
        )}
      </div>

      {!needed ? (
        <p className="glass-inset rounded-2xl p-4 text-sm text-slate-800">{t('A first financial year shorter than 6 months needs no CP204. The estimate starts with the next year.')}</p>
      ) : (
        <>
          <div className="space-y-3 border-t border-slate-900/10 pt-4">
            <div className="flex items-center justify-between gap-3">
              <label htmlFor={`${id}-profit`} className="text-sm text-slate-800">{t('Expected taxable profit')}</label>
              <AmountInput id={`${id}-profit`} value={company.profit ?? undefined} onChange={value => update({ profit: value ?? null })} />
            </div>
            {tax !== null && <p className="text-xs text-slate-600">{tx('Tax on this profit: {amount}', { amount: <strong className="text-slate-800">{formatRM(tax, true)}</strong> })}</p>}
            {company.kind === 'other' && <p className="text-xs text-slate-600">{t('Trusts and co-operatives have their own rates, so enter your estimate yourself.')}</p>}
            {!company.isNew && (
              <div>
                <div className="flex items-center justify-between gap-3">
                  <label htmlFor={`${id}-last`} className="text-sm text-slate-800">{t('Last year’s estimate, after any changes')}</label>
                  <AmountInput id={`${id}-last`} value={company.lastEstimate ?? undefined} onChange={value => update({ lastEstimate: value ?? null })} />
                </div>
                {minimum > 0 && <p className="text-xs text-slate-600 mt-1">{tx('This year’s estimate must be at least 85% of it: {amount}', { amount: <strong className="text-slate-800">{formatRM(minimum)}</strong> })}</p>}
              </div>
            )}
            <div className="flex items-center justify-between gap-3">
              <label htmlFor={`${id}-estimate`} className="text-sm font-bold text-slate-800">{t('Tax estimate for CP204')}</label>
              <AmountInput id={`${id}-estimate`} value={company.estimate ?? undefined} onChange={value => update({ estimate: value ?? null })} />
            </div>
            {suggested !== null && suggested !== company.estimate && (
              <button onClick={() => update({ estimate: suggested })} className="text-sm font-medium text-indigo-700">{t('Use {amount}', { amount: formatRM(suggested) })}</button>
            )}
            {estimate > 0 && estimate < minimum && <p className="text-sm font-medium text-red-700">{t('Below the 85% minimum of {amount}. You can lower it later with CP204A.', { amount: formatRM(minimum) })}</p>}
            {penalty > 0 && (
              <p className="text-sm font-medium text-amber-800">
                {t('Low for this profit: at {tax} of tax, LHDN would add {penalty}. An estimate of {safe} or more avoids this.', { tax: formatRM(tax!), penalty: formatRM(penalty, true), safe: formatRM(safeEstimate(tax!)) })}
              </p>
            )}
          </div>

          <dl className="glass-raised rounded-2xl p-4 text-sm space-y-1.5">
            {([
              ['Send CP204 by', cp204Deadline(company)], ['First instalment', schedule[0].due], ['Tax return and balance by', cp204ReturnDate(company)],
            ] as [Text, string][]).map(([label, date]) => (
              <div key={label} className="flex justify-between gap-4"><dt className="text-slate-700">{t(label)}</dt><dd className="font-bold text-slate-800">{shortDate(date)}</dd></div>
            ))}
          </dl>

          {estimate > 0 && (
            <>
              <div>
                <p className="text-xs text-slate-600">{t('Tick an instalment once it is paid. A late one costs 10% more.')}</p>
                <Schedule id={id} schedule={schedule} paid={company.paid} graceDays={0} onChange={next => update({ paid: next })} />
                <p className="text-sm text-slate-800 pt-3 border-t border-slate-900/10">{tx('Paid {paid} of {total}', { paid: <strong className="tabular-nums">{formatRM(paid)}</strong>, total: <strong className="tabular-nums">{formatRM(total)}</strong> })}</p>
              </div>

              <div className="flex flex-wrap gap-3">
                <CalendarButton prefix={cp204Prefix(company)} planned={cp204Reminders(company, today)} {...calendar} />
                <button onClick={() => download(cp204Pdf(company) as BlobPart, 'application/pdf', `CP204-YA${cp204Year(company)}.pdf`)} className="flex items-center gap-2 glass-raised hover:bg-white text-slate-800 text-sm font-medium px-4 py-2.5 rounded-xl">
                  <FileText size={16} />{' '}{t('Download PDF')}
                </button>
              </div>

              <details className="glass-inset rounded-2xl p-4">
                <summary className="text-sm font-bold text-slate-800 cursor-pointer">{t('Change the estimate (CP204A)')}</summary>
                <div className="space-y-3 mt-3 text-sm text-slate-800">
                  <p className="text-slate-700">{t('Possible in the 6th, 9th and 11th month of the financial year.')}</p>
                  {company.revisions.map((revision, i) => (
                    <div key={revision.month} className="flex items-center justify-between gap-3">
                      <span>{t('Month {month}: {amount} from instalment {number}', { month: revision.month, amount: formatRM(revision.total), number: revision.from + 1 })}</span>
                      {i === company.revisions.length - 1 && (
                        <button aria-label={t('Delete the change in month {month}', { month: revision.month })} onClick={() => update({ revisions: company.revisions.slice(0, -1) })} className="p-2 text-slate-600 hover:text-red-600"><Trash2 size={16} /></button>
                      )}
                    </div>
                  ))}
                  {window && from !== undefined ? (
                    <>
                      <div className="flex items-center justify-between gap-3">
                        <label htmlFor={`${id}-month`}>{t('Sent in')}</label>
                        <select id={`${id}-month`} value={window.month} onChange={event => { setMonth(Number(event.target.value)); setChosenFrom(undefined); }} className="glass-field rounded-xl px-3 py-2 text-sm">
                          {open.map(item => <option key={item.month} value={item.month}>{t('Month {month}, until {date}', { month: item.month, date: shortDate(item.closes) })}</option>)}
                        </select>
                      </div>
                      <div className="flex items-center justify-between gap-3">
                        <label htmlFor={`${id}-from`}>{t('Counts from')}</label>
                        <select id={`${id}-from`} value={from} onChange={event => setChosenFrom(Number(event.target.value))} className="glass-field rounded-xl px-3 py-2 text-sm">
                          {window.from.map(index => <option key={index} value={index}>{t('Instalment {number}, {date}', { number: index + 1, date: shortDate(schedule[index].due) })}</option>)}
                        </select>
                      </div>
                      {company.isNew && <p className="text-xs text-slate-600">{t('LHDN only publishes these starting instalments for existing companies. For a first year, check the number on LHDN’s notice.')}</p>}
                      <div className="flex items-center justify-between gap-3">
                        <label htmlFor={`${id}-new`}>{t('New estimate')}</label>
                        <AmountInput id={`${id}-new`} value={newTotal} onChange={setNewTotal} />
                      </div>
                      {preview && (
                        <p>
                          {preview[from].amount === 0
                            ? t('Instalments {from} to {to} stop. What was due before already covers the new estimate.', { from: from + 1, to: company.months })
                            : t('Instalments {from} to {to} become {amount} each.', { from: from + 1, to: company.months, amount: formatRM(preview[from].amount, preview[from].amount % 1 !== 0) })}
                        </p>
                      )}
                      <button onClick={saveRevision} disabled={newTotal === undefined} className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-medium px-4 py-2.5 rounded-xl">{t('Save the change')}</button>
                    </>
                  ) : <p className="text-slate-700">{t('No more changes are possible for this financial year.')}</p>}
                </div>
              </details>
            </>
          )}
        </>
      )}
    </section>
  );
};

export default Cp204Card;
