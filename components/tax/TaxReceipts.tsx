import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { TaxReceipt, TaxReturn } from '../../types';
import { AutoAmount, formatRM } from '../../services/tax/compute';
import { TaxYear, allFields } from '../../services/tax/rules';
import Modal from '../Modal';
import AmountInput from '../AmountInput';

interface TaxReceiptsProps {
  rules: TaxYear;
  taxReturn: TaxReturn;
  auto: AutoAmount[];
  onChange: (patch: Partial<TaxReturn>) => void;
}

const TaxReceipts: React.FC<TaxReceiptsProps> = ({ rules, taxReturn, auto, onChange }) => {
  const { year } = rules;
  const today = new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD in local time
  const emptyDraft = {
    field: 'lifestyle', description: '', amount: undefined as number | undefined,
    date: today.startsWith(String(year)) ? today : `${year}-12-31`,
  };
  const [isAdding, setIsAdding] = useState(false);
  const [draft, setDraft] = useState(emptyDraft);

  const fields = allFields(rules).filter(field => field.receipts);
  const nameOf = (id: string) => {
    const field = fields.find(item => item.id === id);
    return field ? `${field.code} ${field.label}` : id;
  };
  const receipts = [...taxReturn.receipts].sort((a, b) => b.date.localeCompare(a.date));
  const bills = auto.filter(item => item.billId);
  const total = [...receipts, ...bills].reduce((sum, item) => sum + item.amount, 0);
  const isEmpty = receipts.length + bills.length === 0;

  const save = (event: React.FormEvent) => {
    event.preventDefault();
    if (!draft.amount) return;
    const receipt: TaxReceipt = {
      id: Date.now().toString(), field: draft.field, amount: draft.amount, date: draft.date,
      description: draft.description.trim() || nameOf(draft.field),
    };
    onChange({ receipts: [...taxReturn.receipts, receipt] });
    setIsAdding(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <p className="text-sm text-slate-700">
          {isEmpty
            ? `Record what you can claim as you spend in ${year}.`
            : <><span className="font-bold text-slate-800 tabular-nums">{formatRM(total, true)}</span> recorded for {year}</>}
        </p>
        <button
          onClick={() => { setDraft(emptyDraft); setIsAdding(true); }}
          className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium px-4 py-2.5 rounded-xl shrink-0"
        >
          <Plus size={16} /> Add receipt
        </button>
      </div>

      <div className="glass rounded-3xl divide-y divide-slate-900/10">
        {receipts.map(receipt => (
          <div key={receipt.id} className="flex items-center gap-3 p-4">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-slate-800 truncate">{receipt.description}</p>
              <p className="text-xs text-slate-600">{receipt.date}, {nameOf(receipt.field)}</p>
            </div>
            <span className="text-sm font-bold text-slate-800 tabular-nums">{formatRM(receipt.amount, true)}</span>
            <button
              aria-label={`Delete ${receipt.description}`}
              onClick={() => onChange({ receipts: taxReturn.receipts.filter(item => item.id !== receipt.id) })}
              className="p-2 text-slate-600 hover:text-red-600"
            >
              <Trash2 size={16} />
            </button>
          </div>
        ))}
        {receipts.length === 0 && (
          <p className="p-8 text-center text-sm text-slate-600">No receipts yet. Add one, or send a photo to the assistant and let it file the receipt for you.</p>
        )}
      </div>

      {bills.length > 0 && (
        <details className="glass rounded-3xl p-4">
          <summary className="cursor-pointer text-sm font-medium text-slate-800">
            {bills.length} paid internet {bills.length === 1 ? 'bill' : 'bills'}, <span className="font-bold tabular-nums">{formatRM(bills.reduce((sum, item) => sum + item.amount, 0), true)}</span> for G9 Lifestyle
          </summary>
          <p className="text-xs text-slate-600 mt-2">Added from the Bills page. Remove any bill that is not in your name.</p>
          <ul className="divide-y divide-slate-900/10 mt-2">
            {bills.map(item => (
              <li key={item.billId} className="flex items-center gap-3 py-1.5 text-sm text-slate-800">
                <span className="min-w-0 flex-1 truncate">{item.source}, {item.date}</span>
                <span className="font-bold tabular-nums">{formatRM(item.amount, true)}</span>
                <button
                  aria-label={`Do not claim ${item.source}, ${item.date}`}
                  onClick={() => onChange({ excludedBillIds: [...taxReturn.excludedBillIds, item.billId!] })}
                  className="p-2 text-slate-600 hover:text-red-600"
                >
                  <Trash2 size={16} />
                </button>
              </li>
            ))}
          </ul>
        </details>
      )}

      {taxReturn.excludedBillIds.length > 0 && (
        <button onClick={() => onChange({ excludedBillIds: [] })} className="text-sm font-medium text-indigo-700">Include the internet bills you removed</button>
      )}
      <p className="text-xs text-slate-700 px-1">
        Keep the original receipts for 7 years: LHDN can ask for them.
      </p>

      <Modal isOpen={isAdding} onClose={() => setIsAdding(false)} title="Add receipt">
        <form onSubmit={save} className="space-y-4">
          <div>
            <label htmlFor="receipt-field" className="block text-sm font-medium text-slate-700 mb-1">Claim under</label>
            <select
              id="receipt-field"
              value={draft.field}
              onChange={event => setDraft({ ...draft, field: event.target.value })}
              className="w-full glass-field rounded-xl p-3 text-sm"
            >
              {fields.map(field => <option key={field.id} value={field.id}>{field.code} {field.label}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="receipt-description" className="block text-sm font-medium text-slate-700 mb-1">What you paid for</label>
            <input
              id="receipt-description"
              value={draft.description}
              onChange={event => setDraft({ ...draft, description: event.target.value })}
              className="w-full glass-field rounded-xl p-3 text-sm"
            />
          </div>
          <div className="flex gap-4">
            <div>
              <label htmlFor="receipt-amount" className="block text-sm font-medium text-slate-700 mb-1">Amount</label>
              <AmountInput id="receipt-amount" value={draft.amount} onChange={amount => setDraft({ ...draft, amount })} />
            </div>
            <div className="flex-1 min-w-0">
              <label htmlFor="receipt-date" className="block text-sm font-medium text-slate-700 mb-1">Date paid</label>
              <input
                id="receipt-date"
                type="date"
                required
                min={`${year}-01-01`}
                max={`${year}-12-31`}
                value={draft.date}
                onChange={event => setDraft({ ...draft, date: event.target.value })}
                className="w-full glass-field rounded-xl p-2 text-sm"
              />
            </div>
          </div>
          <button type="submit" disabled={!draft.amount} className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-medium py-3 rounded-xl">Add receipt</button>
        </form>
      </Modal>
    </div>
  );
};

export default TaxReceipts;
