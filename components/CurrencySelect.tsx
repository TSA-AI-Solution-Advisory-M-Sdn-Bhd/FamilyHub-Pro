import React from 'react';
import { WORLD_CURRENCIES } from '../constants';
import { currencyName, joinText } from '../services/i18n';

interface CurrencySelectProps {
  id?: string;
  value: string;
  onChange: (code: string) => void;
  className: string;
  /** Only the codes, for narrow places */
  short?: boolean;
  'aria-label'?: string;
}

const CurrencySelect: React.FC<CurrencySelectProps> = ({ value, onChange, short = false, ...rest }) => {
  const codes = WORLD_CURRENCIES.map(currency => currency.code);
  return (
    <select value={value} onChange={event => onChange(event.target.value)} {...rest}>
      {/* A scanned document can be in a currency outside the list */}
      {(codes.includes(value) ? codes : [value, ...codes]).map(code => <option key={code} value={code}>{short ? code : joinText(code, currencyName(code))}</option>)}
    </select>
  );
};

export default CurrencySelect;
