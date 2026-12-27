import React, { useEffect, useRef, useState } from 'react';
import { Bot, Check, Loader2, Paperclip, Send, X } from 'lucide-react';
import { AppSettings, Bill, Subscription, TaxReturn } from '../../types';
import { AutoAmount, TaxResult, formatRM } from '../../services/tax/compute';
import { TaxYear, allFields, taxRules } from '../../services/tax/rules';
import { ASSESSMENTS, FORMS } from '../../services/tax/export';
import { Proposal, askTaxAssistant } from '../../services/tax/assistant';
import { AiFile, hasAiKey, readAiFile } from '../../services/ai';
import { savedNews } from '../../services/tax/news';
import { getRates } from '../../services/rates';
import { Text, formatDate, joinText, t, tx } from '../../services/i18n';

interface TaxAssistantProps {
  rules: TaxYear;
  taxReturn: TaxReturn;
  result: TaxResult;
  auto: AutoAmount[];
  bills: Bill[];
  subscriptions: Subscription[];
  settings: AppSettings;
  onChange: (patch: Partial<TaxReturn>) => void;
  onOpenSettings: () => void;
}

interface Message {
  role: 'user' | 'model';
  text: string;
  proposal?: Proposal | null;
  /** What the form held before the changes were applied */
  before?: Pick<TaxReturn, 'assessment' | 'form' | 'values'>;
}

const SUGGESTIONS: Text[] = ['What can I still claim this year?', 'Explain my tax step by step', 'Which documents do I need?'];

const TaxAssistant: React.FC<TaxAssistantProps> = ({ rules, taxReturn, result, auto, bills, subscriptions, settings, onChange, onOpenSettings }) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [attachment, setAttachment] = useState<AiFile | null>(null);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const ready = hasAiKey(settings);

  // Scroll the conversation only, not the page around it
  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, isLoading]);

  const attach = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = ''; // Allow picking the same file again
    if (!file) return;
    setError('');
    readAiFile(file).then(setAttachment, () => setError(t('This file could not be read. Use a photo, or a PDF under 10 MB.')));
  };

  const send = async (question: string) => {
    if ((!question.trim() && !attachment) || isLoading) return;
    const file = attachment;
    setMessages(list => [...list, { role: 'user', text: [question.trim(), file && t('Attached: {name}', { name: file.name })].filter(Boolean).join('\n') }]);
    setInput('');
    setAttachment(null);
    setError('');
    setIsLoading(true);
    try {
      const news = savedNews()?.items ?? [];
      const reply = await askTaxAssistant(settings, { rules, taxReturn, result, auto, bills, subscriptions, news, rates: getRates() }, messages, question.trim(), file);
      setMessages(list => [...list, { role: 'model', text: reply.text, proposal: reply.proposal }]);
    } catch (cause) {
      console.error('Tax assistant:', cause);
      setError(t('The assistant did not answer. Check your connection and the AI key in Admin, then send it again.'));
      setInput(question);
      setAttachment(file);
    } finally {
      setIsLoading(false);
    }
  };

  const mark = (index: number, before: Message['before']) =>
    setMessages(list => list.map((message, i) => (i === index ? { ...message, before } : message)));

  const apply = (index: number, proposal: Proposal) => {
    mark(index, { assessment: taxReturn.assessment, form: taxReturn.form, values: taxReturn.values });
    onChange({
      assessment: proposal.assessment ?? taxReturn.assessment,
      form: proposal.form ?? taxReturn.form,
      values: { ...taxReturn.values, ...proposal.values },
      receipts: [...taxReturn.receipts, ...proposal.receipts],
    });
  };

  // Puts back only what this suggestion changed, so later edits stay
  const undo = (index: number, proposal: Proposal, before: NonNullable<Message['before']>) => {
    const values = { ...taxReturn.values };
    Object.keys(proposal.values).forEach(id => {
      if (before.values[id] === undefined) delete values[id];
      else values[id] = before.values[id];
    });
    const added = new Set(proposal.receipts.map(receipt => receipt.id));
    mark(index, undefined);
    onChange({
      assessment: proposal.assessment ? before.assessment : taxReturn.assessment,
      form: proposal.form ? before.form : taxReturn.form,
      values,
      receipts: taxReturn.receipts.filter(receipt => !added.has(receipt.id)),
    });
  };

  // Older suggestions can name items that only Form B has
  const fields = new Map(allFields(taxRules(rules.year, 'B')).map(field => [field.id, field]));
  allFields(rules).forEach(field => fields.set(field.id, field));
  const show = (id: string, value: number | undefined) => {
    const kind = fields.get(id)?.kind;
    if (kind === 'flag') return value ? t('Yes') : t('No');
    return kind === 'count' ? String(value ?? 0) : formatRM(value ?? 0, true);
  };

  const renderProposal = (message: Message, index: number) => {
    const proposal = message.proposal!;
    const old = message.before ?? taxReturn;
    return (
      <div className="mt-3 pt-3 border-t border-slate-900/10 space-y-2">
        <ul className="space-y-1.5 text-xs text-slate-800">
          {proposal.form && <li>{tx('Form: {name}', { name: <strong>{t(FORMS[proposal.form])}</strong> })}</li>}
          {proposal.assessment && <li>{tx('Situation: {name}', { name: <strong>{t(ASSESSMENTS[proposal.assessment])}</strong> })}</li>}
          {Object.entries(proposal.values).map(([id, value]) => (
            <li key={id}>
              {tx('{field}: {old} to {new}', {
                field: `${fields.get(id)!.code} ${fields.get(id)!.label}`, old: show(id, old.values[id]), new: <strong className="tabular-nums">{show(id, value)}</strong>,
              })}
            </li>
          ))}
          {proposal.receipts.map(receipt => (
            <li key={receipt.id}>
              {t('New receipt, {code}', { code: fields.get(receipt.field)!.code })}: {joinText(receipt.description, formatDate(receipt.date))}{' '}<strong className="tabular-nums">{formatRM(receipt.amount, true)}</strong>
            </li>
          ))}
        </ul>
        {message.before ? (
          <div className="flex items-center gap-3 text-xs">
            <span className="flex items-center gap-1 font-medium text-emerald-800"><Check size={14} />{' '}{t('Applied')}</span>
            <button onClick={() => undo(index, proposal, message.before!)} className="font-medium text-indigo-700">{t('Undo')}</button>
          </div>
        ) : (
          <button onClick={() => apply(index, proposal)} className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium px-3 py-2 rounded-lg">{t('Apply to my form')}</button>
        )}
      </div>
    );
  };

  return (
    <section aria-label={t('Tax assistant')} className="glass rounded-3xl p-4 flex flex-col">
      <h3 className="font-bold text-slate-800 flex items-center gap-2 mb-1"><Bot size={18} className="text-indigo-600" />{' '}{t('Tax assistant')}</h3>
      <p className="text-xs text-slate-600 mb-3">{t('Send your EA form or a receipt, or ask in any language. It suggests changes; you decide.')}</p>

      {!ready ? (
        <div className="glass-inset rounded-2xl p-4 text-sm text-slate-700 space-y-3">
          <p>{t('The assistant needs your own AI key. Google Gemini gives one for free. Everything else on this page works without it.')}</p>
          <button onClick={onOpenSettings} className="bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium px-4 py-2 rounded-xl">{t('Add a key in Admin')}</button>
        </div>
      ) : (
        <>
          <div ref={listRef} role="log" className="space-y-3 overflow-y-auto max-h-[60dvh] lg:max-h-[max(12rem,calc(100dvh-41rem))] no-scrollbar">
            {messages.length === 0 && (
              <div className="flex flex-wrap gap-2">
                {SUGGESTIONS.map(text => (
                  <button key={text} onClick={() => send(t(text))} className="glass-inset hover:bg-white/70 rounded-full px-3 py-2 text-xs text-slate-800 text-left">{t(text)}</button>
                ))}
              </div>
            )}
            {messages.map((message, index) => (
              <div key={index} className={message.role === 'user' ? 'flex justify-end' : ''}>
                <div className={`rounded-2xl p-3 text-sm leading-relaxed whitespace-pre-wrap break-words ${message.role === 'user' ? 'bg-indigo-600 text-white max-w-[85%]' : 'glass-raised text-slate-800'}`}>
                  {message.text}
                  {message.proposal && renderProposal(message, index)}
                </div>
              </div>
            ))}
            {isLoading && <p className="flex items-center gap-2 text-sm text-slate-600"><Loader2 size={16} className="animate-spin" />{' '}{t('Reading your return…')}</p>}
          </div>

          {error && <p role="alert" className="text-xs font-medium text-red-700 mt-3">{error}</p>}
          {attachment && (
            <p className="flex items-center gap-2 text-xs text-slate-800 mt-3">
              <Paperclip size={14} /> <span className="truncate">{attachment.name}</span>
              <button aria-label={t('Remove attachment')} onClick={() => setAttachment(null)} className="p-1"><X size={14} /></button>
            </p>
          )}

          <form onSubmit={event => { event.preventDefault(); send(input); }} className="flex items-end gap-2 mt-3">
            <input ref={fileRef} type="file" accept="image/*,application/pdf" className="hidden" onChange={attach} />
            <button type="button" aria-label={t('Attach a photo or PDF')} onClick={() => fileRef.current?.click()} className="p-2.5 text-slate-600 hover:text-indigo-600"><Paperclip size={18} /></button>
            <textarea
              aria-label={t('Ask the tax assistant')}
              rows={1}
              value={input}
              onChange={event => setInput(event.target.value)}
              onKeyDown={event => {
                // isComposing: Enter also confirms a word in Chinese input methods
                if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                  event.preventDefault();
                  send(input);
                }
              }}
              placeholder={t('Ask a question…')}
              className="flex-1 min-w-0 glass-field rounded-xl px-3 py-2.5 text-sm resize-none"
            />
            <button type="submit" aria-label={t('Send')} disabled={isLoading || (!input.trim() && !attachment)} className="p-3 rounded-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white"><Send size={16} /></button>
          </form>
          <p className="text-[11px] text-slate-600 mt-2">{t('Your figures, bills and attachments go to your AI provider. Your name, tax number and employers’ names are not sent, so cover them on photos. Answers can be wrong: check them with LHDN.')}</p>
        </>
      )}
    </section>
  );
};

export default TaxAssistant;
