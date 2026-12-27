import React, { useState } from 'react';
import { AlertTriangle, Check, Copy, ExternalLink, FileSpreadsheet, FileText, Info } from 'lucide-react';
import { TaxData } from '../../types';
import { Worksheet, filingSteps, taxCsv, taxPdf } from '../../services/tax/export';
import { download } from '../../services/download';
import { LINKS } from '../../services/tax/rules';
import { t } from '../../services/i18n';

interface TaxFilingProps {
  sheet: Worksheet;
  onChangeDetails: (patch: Partial<Pick<TaxData, 'name' | 'tin'>>) => void;
}

const TaxFiling: React.FC<TaxFilingProps> = ({ sheet, onChangeDetails }) => {
  const { data, rules, result } = sheet;
  const [copied, setCopied] = useState('');
  const fileName = `form-${rules.form}-YA${rules.year}`;
  const isOpen = new Date() >= new Date(rules.year + 1, 2, 1); // e-Filing usually opens in March

  const copy = async (key: string, amount: number) => {
    await navigator.clipboard.writeText(String(amount));
    setCopied(key);
  };

  return (
    <div className="space-y-6">
      {result.checks.length > 0 && (
        <section className="glass rounded-3xl p-5">
          <h3 className="font-bold text-slate-800 mb-3">{t('Check before you file')}</h3>
          <ul className="space-y-3">
            {result.checks.map(check => (
              <li key={check.text} className="flex gap-3 text-sm text-slate-800">
                {check.urgent
                  ? <AlertTriangle size={18} className="text-amber-700 shrink-0 mt-0.5" aria-label={t('Needs action')} />
                  : <Info size={18} className="text-slate-600 shrink-0 mt-0.5" aria-label={t('Note')} />}
                {check.text}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="glass rounded-3xl p-5 space-y-4">
        <h3 className="font-bold text-slate-800">{t('1. Download your completed worksheet')}</h3>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="tax-name" className="block text-sm font-medium text-slate-700 mb-1">{t('Name as on your IC')}</label>
            <input id="tax-name" autoComplete="name" value={data.name} onChange={event => onChangeDetails({ name: event.target.value })} className="w-full glass-field rounded-xl p-3 text-sm" />
          </div>
          <div>
            <label htmlFor="tax-tin" className="block text-sm font-medium text-slate-700 mb-1">{t('Tax number (TIN)')}</label>
            <input id="tax-tin" autoComplete="off" placeholder={t('IG 10234567080')} value={data.tin} onChange={event => onChangeDetails({ tin: event.target.value })} className="w-full glass-field rounded-xl p-3 text-sm" />
          </div>
        </div>
        <p className="text-xs text-slate-600">{t('Both are optional and only printed on your download. They stay on this device.')}</p>
        <div className="flex flex-wrap gap-3">
          <button onClick={() => download(taxPdf(sheet) as BlobPart, 'application/pdf', `${fileName}.pdf`)} className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium px-4 py-3 rounded-xl">
            <FileText size={18} />{' '}{t('Download PDF')}
          </button>
          <button onClick={() => download(taxCsv(sheet), 'text/csv;charset=utf-8', `${fileName}.csv`)} className="flex items-center gap-2 glass-raised text-slate-800 text-sm font-medium px-4 py-3 rounded-xl hover:bg-white">
            <FileSpreadsheet size={18} />{' '}{t('Download for Excel')}
          </button>
        </div>
      </section>

      <section className="glass rounded-3xl p-5 space-y-4">
        <h3 className="font-bold text-slate-800">{t('2. Submit in MyTax')}</h3>
        <p className="text-sm text-slate-700">
          {t('LHDN has accepted only online returns from individuals since YA 2023, and only you can sign yours. No app can send it for you.')}
          {!isOpen && ` ${t('e-Filing for YA {year} usually opens in March {next}.', { year: rules.year, next: rules.year + 1 })}`}
        </p>
        <ol className="space-y-2 text-sm text-slate-800 list-decimal pl-5">
          {filingSteps(rules.form).map(step => <li key={step} className="pl-1 break-words">{step}</li>)}
        </ol>
        <a href={LINKS.myTax} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium px-4 py-3 rounded-xl">
          {t('Open MyTax')}{' '}<ExternalLink size={16} />
        </a>
      </section>

      <section className="glass rounded-3xl p-5">
        <h3 className="font-bold text-slate-800">{t('3. Copy your figures')}</h3>
        <p className="text-sm text-slate-700 mt-1 mb-3">{t('Only the items you type. e-{form} works out the totals itself.', { form: rules.form })}</p>
        {result.sections.map(section => {
          const lines = section.lines.filter(line => !line.computed && line.amount > 0);
          return lines.length > 0 && (
            <div key={section.title} className="mb-4 last:mb-0">
              <h4 className="text-xs font-bold text-slate-600 mb-1">{section.title}</h4>
              <ul className="divide-y divide-slate-900/10">
                {lines.map(line => {
                  const key = `${line.code}-${line.label}`;
                  return (
                    <li key={key} className="flex items-center gap-3 py-2">
                      <span className="w-16 shrink-0 text-xs font-bold text-slate-700">{line.code}</span>
                      <span className="flex-1 min-w-0 text-sm text-slate-800">{line.label}</span>
                      <span className="text-sm font-bold text-slate-800 tabular-nums">{line.amount.toLocaleString('en-MY')}</span>
                      <button aria-label={t('Copy {code} {label}', { code: line.code, label: line.label })} onClick={() => copy(key, line.amount)} className="p-2 text-slate-600 hover:text-indigo-600">
                        {copied === key ? <Check size={16} className="text-emerald-700" /> : <Copy size={16} />}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
        {!result.sections.some(section => section.lines.some(line => !line.computed && line.amount > 0)) && (
          <p className="text-sm text-slate-600">{t('Fill in the form first. Your figures appear here with their item numbers.')}</p>
        )}
      </section>
    </div>
  );
};

export default TaxFiling;
