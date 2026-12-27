import React, { useState } from 'react';
import { ExternalLink, Plus } from 'lucide-react';
import { Cp204, Cp500, TaxData } from '../../types';
import { cp204Steps, newCp204 } from '../../services/tax/instalments';
import { CP_FORMS } from '../../services/tax/cpForms';
import { LINKS, TAX_YEAR_LIST } from '../../services/tax/rules';
import Cp500Card from './Cp500Card';
import Cp204Card from './Cp204Card';
import { CalendarProps } from './InstalmentParts';
import { t } from '../../services/i18n';

interface CpFormsProps extends CalendarProps {
  data: TaxData;
  taxYear: number;
  expectedTax: (year: number) => number | null;
  item: string;
  onChange: (patch: Partial<TaxData>) => void;
}

/** Tax paid ahead (CP500, CP204) and a guide to LHDN's other forms */
const CpForms: React.FC<CpFormsProps> = ({ data, taxYear, expectedTax, item, onChange, ...calendar }) => {
  const [year, setYear] = useState(taxYear);
  const years = [...new Set([new Date().getFullYear() + 1, ...TAX_YEAR_LIST])].sort((a, b) => b - a);
  const companies = data.cp204 ?? [];

  const saveCp500 = (cp500: Cp500) => onChange({ cp500: { ...data.cp500, [year]: cp500 } });
  const saveCompany = (company: Cp204) => onChange({ cp204: companies.map(entry => (entry.id === company.id ? company : entry)) });
  // Most companies close their books in December, and CP204 is due before the year starts
  const addCompany = () => onChange({ cp204: [...companies, newCp204(`${new Date().getFullYear() + (new Date().getMonth() >= 9 ? 1 : 0)}-01-01`)] });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <p className="text-sm text-slate-700">{t('Tax you pay ahead during the year. Everything here stays on this device; only the dates go to the family calendar.')}</p>
        <div className="shrink-0">
          <label htmlFor="cp500-year" className="sr-only">{t('Year of the CP500 instalments')}</label>
          <select id="cp500-year" value={year} onChange={event => setYear(Number(event.target.value))} className="glass-field rounded-xl px-3 py-2.5 text-sm font-bold">
            {years.map(option => <option key={option} value={option}>{option}</option>)}
          </select>
        </div>
      </div>

      <Cp500Card key={year} year={year} cp500={data.cp500?.[year]} expectedTax={expectedTax(year)} item={item} onChange={saveCp500} {...calendar} />

      <section className="glass rounded-3xl p-5 space-y-3" aria-label={t('CP204')}>
        <h3 className="font-bold text-slate-800">{t('CP204: company tax estimate')}</h3>
        <p className="text-sm text-slate-700">
          {t('Companies, LLPs, trusts and co-operatives estimate their tax before each financial year and pay it in monthly instalments. Sole proprietors and partners use CP500 instead.')}
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <button onClick={addCompany} className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium px-4 py-2.5 rounded-xl"><Plus size={16} />{' '}{t('Add a company')}</button>
          <a href={LINKS.cp204} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-sm font-medium text-indigo-700 hover:underline">{t('LHDN on CP204')}{' '}<ExternalLink size={14} /></a>
        </div>
        {companies.length > 0 && <ol className="list-decimal pl-5 space-y-1 text-sm text-slate-700">{cp204Steps().map(step => <li key={step} className="break-words">{step}</li>)}</ol>}
      </section>
      {companies.map(company => (
        <Cp204Card key={company.id} company={company} onChange={saveCompany} onDelete={() => onChange({ cp204: companies.filter(entry => entry.id !== company.id) })} {...calendar} />
      ))}

      <section className="glass rounded-3xl p-5">
        <h3 className="font-bold text-slate-800">{t('Which LHDN form is which')}</h3>
        {CP_FORMS.map(group => (
          <div key={group.title} className="mt-4">
            <h4 className="text-sm font-bold text-slate-800">{t(group.title)}</h4>
            <dl className="divide-y divide-slate-900/10">
              {group.forms.map(form => (
                <div key={form.code} className="flex gap-3 py-2.5 text-sm">
                  <dt className="w-16 shrink-0 font-bold text-slate-800">{form.code}</dt>
                  <dd className="min-w-0 text-slate-700">{t(form.what)} <span className="block font-medium text-slate-800">{t(form.when)}</span></dd>
                </div>
              ))}
            </dl>
            <a href={group.link[1]} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-sm font-medium text-indigo-700 hover:underline mt-1">{t(group.link[0])} <ExternalLink size={14} /></a>
          </div>
        ))}
      </section>
    </div>
  );
};

export default CpForms;
