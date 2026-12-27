import React, { useState } from 'react';
import { YearStats, monthName } from '../../services/meeting/stats';
import { formatDate, t } from '../../services/i18n';

interface SpendingChartProps {
  year: number;
  months: YearStats['months'];
  money: (amount: number) => string;
}

const NOW = '#4f46e5';
const BEFORE = '#7686ab'; // Grey on purpose: last year is only there to compare with

/** A round number at or above the highest month */
const niceTop = (value: number) => {
  const unit = 10 ** Math.floor(Math.log10(value));
  return [1, 2, 4, 5, 10].map(step => step * unit).find(top => top >= value)!;
};

const SpendingChart: React.FC<SpendingChartProps> = ({ year, months, money }) => {
  const [active, setActive] = useState<number | null>(null);
  const hasBefore = months.some(month => month.before > 0);
  const top = niceTop(Math.max(...months.flatMap(month => [month.now, month.before]), 1));
  const series = [
    ...(hasBefore ? [{ key: 'before' as const, year: year - 1, color: BEFORE }] : []),
    { key: 'now' as const, year, color: NOW },
  ];

  return (
    <figure>
      <figcaption className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs text-slate-700">
        <span className="font-medium">{t('Family bills per month')}</span>
        {hasBefore && (
          <span className="flex gap-4">
            {series.map(item => (
              <span key={item.key} className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm" style={{ background: item.color }} />{item.year}</span>
            ))}
          </span>
        )}
      </figcaption>
      <div className="relative h-40 mt-6 ml-12" onPointerLeave={() => setActive(null)}>
        {[1, 0.5, 0].map(level => (
          <div key={level} className="absolute inset-x-0 border-t border-slate-900/10" style={{ bottom: `${level * 100}%` }}>
            <span className="absolute right-full mr-2 -translate-y-1/2 text-[11px] text-slate-600 tabular-nums whitespace-nowrap">{(top * level).toLocaleString('en-MY')}</span>
          </div>
        ))}
        <div className="absolute inset-0 flex">
          {months.map((month, i) => (
            <div
              key={i}
              onPointerEnter={() => setActive(i)}
              onPointerDown={() => setActive(i)}
              className={`relative flex-1 flex items-end justify-center gap-0.5 rounded-t-lg ${active === i ? 'bg-white/50' : ''}`}
            >
              {series.map(item => (
                <div key={item.key} className="w-[32%] max-w-3.5 rounded-t" style={{ height: `${(month[item.key] / top) * 100}%`, background: item.color }} />
              ))}
              {active === i && (
                <div className={`absolute bottom-full mb-1 z-10 glass-raised bg-white rounded-lg px-2.5 py-1.5 text-xs text-slate-800 whitespace-nowrap pointer-events-none ${i < 3 ? 'left-0' : i > 8 ? 'right-0' : ''}`}>
                  <p className="font-bold">{monthName(i)}</p>
                  {series.map(item => <p key={item.key} className="tabular-nums">{item.year}: {money(month[item.key])}</p>)}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
      <div className="flex ml-12 mt-1.5" aria-hidden="true">
        {months.map((_, i) => <span key={i} className="flex-1 text-center text-[11px] text-slate-600"><span className="sm:hidden">{formatDate(new Date(2000, i, 1), { month: 'narrow' })}</span><span className="hidden sm:inline whitespace-nowrap">{monthName(i)}</span></span>)}
      </div>
      <details className="mt-3 text-sm">
        <summary className="cursor-pointer text-xs font-medium text-indigo-700">{t('Show as a table')}</summary>
        <table className="w-full max-w-sm mt-2 text-xs tabular-nums">
          <thead><tr className="text-slate-600"><th scope="col" className="text-left font-medium py-1">{t('Month')}</th>{series.map(item => <th key={item.key} scope="col" className="text-right font-medium py-1">{item.year}</th>)}</tr></thead>
          <tbody>{months.map((month, i) => (
            <tr key={i} className="border-t border-slate-900/10 text-slate-800"><th scope="row" className="text-left font-normal py-1">{monthName(i)}</th>{series.map(item => <td key={item.key} className="text-right py-1">{money(month[item.key])}</td>)}</tr>
          ))}</tbody>
        </table>
      </details>
    </figure>
  );
};

export default SpendingChart;
