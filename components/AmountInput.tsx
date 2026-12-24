import React, { useEffect, useState } from 'react';

interface AmountInputProps {
  id: string;
  value: number | undefined;
  onChange: (value: number | undefined) => void;
  whole?: boolean; // Counts, without a currency
  currency?: string;
  placeholder?: string;
}

const parse = (text: string) => (text === '' || text === '.' ? undefined : Number(text));

/** Keeps what the user types (e.g. "12.") while the form stores a number */
const AmountInput: React.FC<AmountInputProps> = ({ id, value, onChange, whole = false, currency = 'RM', placeholder = '0' }) => {
  const [text, setText] = useState(value?.toString() ?? '');

  useEffect(() => {
    setText(current => (parse(current) === value ? current : value?.toString() ?? ''));
  }, [value]);

  const handleChange = (raw: string) => {
    // Drop thousands separators and anything else that is not part of a number
    const [ringgit, ...cents] = raw.replace(whole ? /[^\d]/g : /[^\d.]/g, '').split('.');
    const next = cents.length ? `${ringgit}.${cents.join('').slice(0, 2)}` : ringgit;
    setText(next);
    onChange(parse(next));
  };

  return (
    <div className={`relative shrink-0 ${whole ? 'w-16' : 'w-32'}`}>
      {!whole && <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-slate-600" aria-hidden="true">{currency}</span>}
      <input
        id={id}
        inputMode={whole ? 'numeric' : 'decimal'}
        autoComplete="off"
        value={text}
        placeholder={placeholder}
        onChange={event => handleChange(event.target.value)}
        className={`w-full glass-field rounded-xl py-2 pr-3 text-sm text-right font-medium tabular-nums ${whole ? 'pl-3' : 'pl-9'}`}
      />
    </div>
  );
};

export default AmountInput;
