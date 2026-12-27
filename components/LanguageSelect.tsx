import React from 'react';
import { Globe } from 'lucide-react';
import { LANGUAGES, Text, t } from '../services/i18n';

interface LanguageSelectProps {
  value: string;
  onChange: (code: string) => void;
  className?: string;
  /** Only the globe. Tapping it opens the same list. */
  small?: boolean;
}

/** Each language is listed in its own words, so it can be found from any other language */
const LanguageSelect: React.FC<LanguageSelectProps> = ({ value, onChange, className = '', small }) => (
  <label className={`flex items-center text-sm font-medium text-slate-800 focus-within:ring-2 ring-indigo-600 ${small ? 'relative justify-center w-8 h-8 shrink-0 glass-inset rounded-full' : 'gap-2 glass-field rounded-xl pl-3'} ${className}`}>
    <Globe size={16} className="shrink-0 text-slate-600" aria-hidden="true" />
    <select aria-label={t('Language')} value={value in LANGUAGES ? value : 'en'} onChange={event => onChange(event.target.value)} className={`cursor-pointer ${small ? 'absolute inset-0 w-full opacity-0' : 'flex-1 min-w-0 bg-transparent outline-none py-2 pr-2'}`}>
      {Object.entries(LANGUAGES).map(([code, { name }]) => <option key={code} value={code} lang={code}>{name}</option>)}
    </select>
  </label>
);

export default LanguageSelect;
