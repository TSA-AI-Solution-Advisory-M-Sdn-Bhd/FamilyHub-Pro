import React from 'react';
import { Total, getRates } from '../services/rates';
import { formatDate, joinText, t } from '../services/i18n';

/** Says how other currencies were counted in a total. Nothing to say when there were none. */
const RateNote: React.FC<{ total: Total; className?: string }> = ({ total: { converted, missing }, className = 'text-xs text-slate-600' }) => {
  const rates = getRates();
  if (!converted && !missing.length) return null;
  return (
    <p className={className}>
      {converted && rates && t('Other currencies are converted at the rates of {date}.', { date: formatDate(rates.date) })}
      {converted && missing.length > 0 && ' '}
      {missing.length > 0 && t('Not counted yet: {currencies}. The exchange rate has not loaded.', { currencies: joinText(...missing) })}
    </p>
  );
};

export default RateNote;
