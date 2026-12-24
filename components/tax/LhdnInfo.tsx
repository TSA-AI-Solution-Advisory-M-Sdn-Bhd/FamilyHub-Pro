import React, { useEffect, useState } from 'react';
import { ExternalLink, Loader2, RefreshCw } from 'lucide-react';
import { formatRM } from '../../services/tax/compute';
import { fetchNews, savedNews } from '../../services/tax/news';
import { CHANGES_2026, LINKS, REBATE, REBATE_MAX_INCOME, TaxYear, UPCOMING_CHANGES } from '../../services/tax/rules';

const OFFICIAL_LINKS: [string, string][] = [
  ['MyTax: file and check your account', LINKS.myTax],
  ['Pay your tax (ByrHASiL)', LINKS.pay],
  ['Tax reliefs', LINKS.reliefs],
  ['Tax rates', LINKS.rates],
  ['Tax rebates', LINKS.rebates],
  ['Do I need to pay tax?', LINKS.whoPays],
  ['Deadlines (filing programme)', LINKS.programme],
  ['Refunds', LINKS.refund],
  ['Forms and explanatory notes', LINKS.forms],
  ['Notes for Form BE (Malay, PDF)', LINKS.notes],
  ['Budget 2026 tax measures (Malay, PDF)', LINKS.budget2026],
  ['Budget 2027 speech and tax measures (Malay, PDF)', LINKS.budget2027],
  ['Contact LHDN', LINKS.contact],
];

const longDate = (date: string) => new Date(`${date}T00:00:00`).toLocaleDateString('en-MY', { day: 'numeric', month: 'long', year: 'numeric' });

const LhdnInfo: React.FC<{ rules: TaxYear }> = ({ rules }) => {
  const [news, setNews] = useState(savedNews);
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [showAll, setShowAll] = useState(false);

  const load = () => {
    setStatus('loading');
    fetchNews().then(latest => { setNews(latest); setStatus('ready'); }, () => setStatus('failed'));
  };
  useEffect(load, []);

  return (
    <div className="space-y-6">
      <section className="glass rounded-3xl p-5">
        <div className="flex items-center justify-between gap-4 mb-3">
          <h3 className="font-bold text-slate-800">Latest from LHDN</h3>
          <button onClick={load} disabled={status === 'loading'} aria-label="Refresh news" className="p-2 text-slate-600 hover:text-indigo-600">
            {status === 'loading' ? <Loader2 size={16} className="animate-spin" /> : <RefreshCw size={16} />}
          </button>
        </div>
        {status === 'failed' && (
          <p className="text-sm text-slate-700 mb-3">
            {news ? 'Could not load the latest news, so this is the last saved list.' : 'Could not load the news.'}{' '}
            <a href={LINKS.news} target="_blank" rel="noreferrer" className="font-medium text-indigo-700 underline">Read it on LHDN’s site</a>
          </p>
        )}
        {news && (
          <>
            <ul className="divide-y divide-slate-900/10">
              {news.items.slice(0, showAll ? undefined : 5).map(item => (
                <li key={item.url}>
                  <a href={item.url} target="_blank" rel="noreferrer" className="block py-3 group">
                    <p className="text-xs text-slate-600">{longDate(item.date)}, {item.type.toLowerCase()}</p>
                    <p className="text-sm font-medium text-slate-800 group-hover:text-indigo-700">{item.title}</p>
                    <p className="text-xs text-slate-600 line-clamp-2 mt-0.5">{item.excerpt}</p>
                  </a>
                </li>
              ))}
            </ul>
            <div className="flex justify-between items-center gap-4 mt-2">
              <button onClick={() => setShowAll(!showAll)} className="text-sm font-medium text-indigo-700">{showAll ? 'Show fewer' : `Show all ${news.items.length}`}</button>
              <p className="text-xs text-slate-600">Loaded {new Date(news.fetchedAt).toLocaleString('en-MY', { dateStyle: 'medium', timeStyle: 'short' })}</p>
            </div>
          </>
        )}
      </section>

      <div className="grid md:grid-cols-2 gap-4">
        <section className="glass rounded-3xl p-5">
          <h3 className="font-bold text-slate-800 mb-3">Deadlines for YA {rules.year}</h3>
          <dl className="text-sm space-y-2">
            <div className="flex justify-between gap-4"><dt className="text-slate-700">Form BE due date</dt><dd className="font-bold text-slate-800">{longDate(rules.dueDate)}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-slate-700">e-Filing accepted until</dt><dd className="font-bold text-slate-800">{longDate(rules.graceDate)}</dd></div>
          </dl>
          <p className="text-xs text-slate-600 mt-3">
            The 15 extra days also cover payment. After them, the return counts as late from the day after the due date and a penalty applies.
            {rules.caution && ' LHDN confirms the dates when it publishes its filing programme for the year.'}
          </p>
        </section>

        <section className="glass rounded-3xl p-5">
          <h3 className="font-bold text-slate-800 mb-3">Who has to file</h3>
          <p className="text-sm text-slate-700">
            Residents with employment income above RM37,333 a year, and anyone whose employer deducts monthly tax. The threshold is higher with a spouse without income or children:
            RM48,000 for a couple, RM50,000 with one child, RM52,000 with two.
          </p>
          <p className="text-sm text-slate-700 mt-2">If you run a business, use Form B: due 30 June, online until 15 July.</p>
        </section>

        <section className="glass rounded-3xl p-5">
          <h3 className="font-bold text-slate-800 mb-3">Tax rates for YA {rules.year}</h3>
          <table className="w-full text-sm tabular-nums">
            <thead><tr className="text-xs text-slate-600"><th scope="col" className="text-left font-medium pb-1">Chargeable income</th><th scope="col" className="text-right font-medium pb-1">Rate on this band</th></tr></thead>
            <tbody>
              {rules.bands.map(([top, rate], i) => {
                const from = i ? rules.bands[i - 1][0] + 1 : 0;
                return (
                  <tr key={top} className="border-t border-slate-900/10">
                    <td className="py-1.5 text-slate-800">{top === Infinity ? `Above ${formatRM(from - 1)}` : `${formatRM(from)} to ${top.toLocaleString('en-MY')}`}</td>
                    <td className="py-1.5 text-right font-bold text-slate-800">{rate}%</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="text-xs text-slate-600 mt-3">
            If chargeable income is {formatRM(REBATE_MAX_INCOME)} or less, tax goes down by {formatRM(REBATE)}, and by another {formatRM(REBATE)} for a spouse without income. Zakat also comes off the tax itself.
          </p>
        </section>

        <section className="glass rounded-3xl p-5">
          <h3 className="font-bold text-slate-800 mb-3">New in YA 2026</h3>
          <ul className="list-disc pl-5 space-y-1.5 text-sm text-slate-700">{CHANGES_2026.map(text => <li key={text}>{text}</li>)}</ul>
        </section>

        <section className="glass rounded-3xl p-5 md:col-span-2">
          <h3 className="font-bold text-slate-800 mb-1">Coming in YA 2027</h3>
          <p className="text-sm text-slate-700 mb-3">Proposed in Budget 2027, for what you earn and spend from 1 January 2027.</p>
          <ul className="list-disc pl-5 space-y-1.5 text-sm text-slate-700">{UPCOMING_CHANGES.map(text => <li key={text}>{text}</li>)}</ul>
        </section>
      </div>

      <section className="glass rounded-3xl p-5">
        <h3 className="font-bold text-slate-800 mb-3">Official pages</h3>
        <ul className="grid sm:grid-cols-2 gap-x-6">
          {OFFICIAL_LINKS.map(([label, url]) => (
            <li key={url}>
              <a href={url} target="_blank" rel="noreferrer" className="flex items-center justify-between gap-3 py-2 text-sm font-medium text-indigo-700 hover:underline">
                {label} <ExternalLink size={14} className="shrink-0" />
              </a>
            </li>
          ))}
        </ul>
        <p className="text-sm text-slate-700 mt-3">
          LHDN contact centre: <a href="tel:+60389111000" className="font-medium text-indigo-700">03-8911 1000</a>, Monday to Friday, 9 am to 5 pm.
          Open MyTax by typing its address, never from a link in a message.
        </p>
        <p className="text-xs text-slate-600 mt-3">Rules on this page were checked against LHDN and Ministry of Finance documents on 24 December 2026.</p>
      </section>
    </div>
  );
};

export default LhdnInfo;
