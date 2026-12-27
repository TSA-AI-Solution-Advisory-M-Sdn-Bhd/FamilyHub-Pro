import React, { useState } from 'react';
import { ExternalLink, FileText, Trash2 } from 'lucide-react';
import { Cp500 } from '../../types';
import {
  CP500_REVISIONS, EMPTY_CP500, cp500Dates, cp500Pdf, cp500Prefix, cp500Reminders, cp500Schedule, cp500Steps, cp502From, safeEstimate, underestimatePenalty,
} from '../../services/tax/instalments';
import { formatRM } from '../../services/tax/compute';
import { LINKS } from '../../services/tax/rules';
import { download } from '../../services/download';
import AmountInput from '../AmountInput';
import { CalendarButton, CalendarProps, Schedule, shortDate, todayIso } from './InstalmentParts';
import { joinText, t, tx } from '../../services/i18n';

interface Cp500CardProps extends CalendarProps {
  year: number;
  cp500: Cp500 | undefined;
  /** The year's tax that PCB and other deductions do not cover, once the form has income */
  expectedTax: number | null;
  /** Item number of CP500 on the chosen form */
  item: string;
  onChange: (cp500: Cp500) => void;
}

const Cp500Card: React.FC<Cp500CardProps> = ({ year, cp500: saved, expectedTax, item, onChange, ...calendar }) => {
  const cp500 = saved ?? EMPTY_CP500;
  const today = todayIso();
  const schedule = cp500Schedule(year, cp500);
  const total = schedule.reduce((sum, instalment) => sum + instalment.amount, 0);
  const paid = Object.values(cp500.paid).reduce((sum, amount) => sum + amount, 0);

  const nextFrom = cp502From(year, today);
  const isClosed = nextFrom < 0;
  const lastRevision = cp500.revisions[cp500.revisions.length - 1];
  const [newTotal, setNewTotal] = useState<number>();
  const [from, setFrom] = useState(isClosed ? 5 : nextFrom);
  const preview = newTotal === undefined ? null : cp500Schedule(year, { ...cp500, revisions: [...cp500.revisions, { from, total: newTotal }] });
  const penalty = expectedTax && newTotal !== undefined ? underestimatePenalty(expectedTax, newTotal) : 0;

  const saveRevision = () => {
    if (newTotal === undefined) return;
    onChange({ ...cp500, revisions: [...cp500.revisions, { from, total: newTotal }] });
    setNewTotal(undefined);
  };

  return (
    <section className="glass rounded-3xl p-5 space-y-4" aria-label={t('CP500')}>
      <div>
        <h3 className="font-bold text-slate-800">{t('CP500: your own instalments for {year}', { year })}</h3>
        <p className="text-sm text-slate-700 mt-1">
          {t('LHDN sends this notice at the start of the year to people with business, rent or royalty income. You pay the year’s tax ahead in six parts.')}
        </p>
      </div>

      <div className="flex items-center justify-between gap-3">
        <label htmlFor="cp500-total" className="text-sm font-medium text-slate-800">{t('Total on your CP500 notice')}</label>
        <AmountInput id="cp500-total" value={cp500.total || undefined} onChange={value => onChange({ ...cp500, total: value ?? 0 })} />
      </div>

      {cp500.total > 0 && (
        <>
          <div>
            <p className="text-xs text-slate-600">{t('Tick an instalment once you have paid it. LHDN gives 30 days from each date.')}</p>
            <Schedule id={`cp500-${year}`} schedule={schedule} paid={cp500.paid} graceDays={30} onChange={next => onChange({ ...cp500, paid: next })} />
            <p className="flex flex-wrap justify-between gap-x-4 gap-y-1 text-sm text-slate-800 pt-3 border-t border-slate-900/10">
              <span>{tx('Paid {paid} of {total}', { paid: <strong className="tabular-nums">{formatRM(paid)}</strong>, total: <strong className="tabular-nums">{formatRM(total)}</strong> })}</span>
              <span className="text-xs text-slate-600 self-center">{t('Paid amounts go into item {item} of your {year} form.', { item, year })}</span>
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <CalendarButton prefix={cp500Prefix(year)} planned={cp500Reminders(year, cp500, today)} {...calendar} />
            <button onClick={() => download(cp500Pdf(year, cp500) as BlobPart, 'application/pdf', `CP500-${year}.pdf`)} className="flex items-center gap-2 glass-raised hover:bg-white text-slate-800 text-sm font-medium px-4 py-2.5 rounded-xl">
              <FileText size={16} />{' '}{t('Download PDF')}
            </button>
          </div>

          <details className="glass-inset rounded-2xl p-4">
            <summary className="text-sm font-bold text-slate-800 cursor-pointer">{t('Change the amount (CP502)')}</summary>
            <div className="space-y-3 mt-3 text-sm text-slate-800">
              <p className="text-slate-700">
                {isClosed
                  ? t('The last day to apply was 31 October {year}. You can still record a change LHDN has agreed to.', { year })
                  : t('Send CP502 to LHDN by 31 October {year}. You can change the amount twice, the first time by 30 June or 31 October.', { year })}
              </p>
              {cp500.revisions.map((revision, i) => (
                <div key={i} className="flex items-center justify-between gap-3">
                  <span>{t('Change {number}: {amount} from instalment {from}', { number: i + 1, amount: formatRM(revision.total), from: revision.from + 1 })}</span>
                  {revision === lastRevision && (
                    <button aria-label={t('Delete change {number}', { number: i + 1 })} onClick={() => onChange({ ...cp500, revisions: cp500.revisions.slice(0, -1) })} className="p-2 text-slate-600 hover:text-red-600"><Trash2 size={16} /></button>
                  )}
                </div>
              ))}
              {cp500.revisions.length < CP500_REVISIONS && (
                <>
                  <div className="flex items-center justify-between gap-3">
                    <label htmlFor="cp502-total">{t('New total for the year')}</label>
                    <AmountInput id="cp502-total" value={newTotal} onChange={setNewTotal} />
                  </div>
                  {expectedTax !== null && (
                    <p className="text-xs text-slate-600">
                      {t('Your {year} form shows {amount} of tax that monthly deductions do not cover.', { year, amount: formatRM(expectedTax) })}{' '}
                      <button onClick={() => setNewTotal(Math.ceil(expectedTax))} className="font-medium text-indigo-700">{t('Use this amount')}</button>
                    </p>
                  )}
                  <div className="flex items-center justify-between gap-3">
                    <label htmlFor="cp502-from">{t('Counts from')}</label>
                    <select id="cp502-from" value={from} onChange={event => setFrom(Number(event.target.value))} className="glass-field rounded-xl px-3 py-2 text-sm">
                      {cp500Dates(year).map((due, i) => <option key={due} value={i} disabled={lastRevision && i <= lastRevision.from}>{joinText(`${i + 1}`, shortDate(due))}</option>)}
                    </select>
                  </div>
                  {!isClosed && <p className="text-xs text-slate-600">{t('If you send CP502 today, it counts from instalment {number}.', { number: nextFrom + 1 })}</p>}
                  {preview && (
                    <p>
                      {t('New instalments: {list}.', { list: joinText(...preview.slice(from).map((instalment, i) => `${from + i + 1}: ${formatRM(instalment.amount, instalment.amount % 1 !== 0)}`)) })}
                    </p>
                  )}
                  {penalty > 0 && (
                    <p className="font-medium text-amber-800">
                      {t('Too low for the tax on your form. At {tax} of tax, LHDN would add {penalty}. A total of {safe} or more avoids this.', { tax: formatRM(expectedTax!), penalty: formatRM(penalty, true), safe: formatRM(safeEstimate(expectedTax!)) })}
                    </p>
                  )}
                  <button onClick={saveRevision} disabled={newTotal === undefined} className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-medium px-4 py-2.5 rounded-xl">{t('Save the change')}</button>
                  <p className="text-xs text-slate-600">{t('Save it once LHDN has sent the new notice, CP503X. Until then the old amounts are due.')}</p>
                </>
              )}
            </div>
          </details>
        </>
      )}

      <details>
        <summary className="text-sm font-medium text-indigo-700 cursor-pointer">{t('How CP500 works')}</summary>
        <ol className="list-decimal pl-5 space-y-1.5 text-sm text-slate-700 mt-2">{cp500Steps().map(step => <li key={step} className="break-words">{step}</li>)}</ol>
        <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm mt-3">
          <a href={LINKS.cp500} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 font-medium text-indigo-700 hover:underline">{t('LHDN on CP500')}{' '}<ExternalLink size={14} /></a>
          <a href={LINKS.cp502Notes} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 font-medium text-indigo-700 hover:underline">{t('CP502 notes (PDF)')}{' '}<ExternalLink size={14} /></a>
        </p>
      </details>
    </section>
  );
};

export default Cp500Card;
