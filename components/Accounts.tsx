import React, { useEffect, useState } from 'react';
import { ChevronRight, KeyRound, Loader2, Trash2 } from 'lucide-react';
import Modal from './Modal';
import { AccountDraft, addAccount, listAccounts, removeAccount, updateAccount } from '../services/accounts';
import { AppUser } from '../services/session';
import { Text, t } from '../services/i18n';

const ROLES: Record<AppUser['role'], Text> = { admin: 'Admin', member: 'Member' };
const EMPTY: AccountDraft = { userId: '', name: '', password: '', role: 'member' };

/** Who can sign in. Only admins see this. */
const Accounts: React.FC<{ user: AppUser }> = ({ user }) => {
  const [accounts, setAccounts] = useState<AppUser[] | null>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<AccountDraft>(EMPTY);
  const [isWorking, setIsWorking] = useState(false);
  const [problem, setProblem] = useState<Text | null>(null);
  const isOwn = editingId === user.id;

  const load = () => listAccounts().then(setAccounts);
  useEffect(() => { void load(); }, []);

  const open = (account?: AppUser) => {
    setEditingId(account?.id ?? null);
    setDraft(account ? { userId: account.userId, name: account.name, password: '', role: account.role } : EMPTY);
    setProblem(null);
    setIsModalOpen(true);
  };

  const run = async (change: Promise<Text | null>) => {
    setIsWorking(true);
    setProblem(null);
    const failure = await change;
    setIsWorking(false);
    setProblem(failure);
    if (failure) return;
    setIsModalOpen(false);
    void load();
  };

  const handleSave = (event: React.FormEvent) => {
    event.preventDefault();
    void run(editingId ? updateAccount(editingId, draft) : addAccount(draft));
  };

  const handleDelete = () => {
    if (editingId && window.confirm(t('Remove the account {userId}? This person can no longer sign in. What they added stays.', { userId: draft.userId }))) {
      void run(removeAccount(editingId));
    }
  };

  return (
    <section>
      <div className="flex justify-between items-center mb-4">
        <div className="flex items-center space-x-2">
          <KeyRound size={18} className="text-indigo-600" />
          <h3 className="font-bold text-slate-800">{t('Sign-in accounts')}</h3>
        </div>
        <button onClick={() => open()} className="text-xs font-medium text-indigo-700 glass px-3 py-1.5 rounded-full">{t('+ Add Account')}</button>
      </div>
      {accounts === null && <p role="alert" className="glass p-4 rounded-2xl text-sm text-slate-700">{t('The accounts cannot be reached. Check your connection and try again.')}</p>}
      <div className="space-y-3">
        {accounts?.map(account => (
          <div key={account.id} onClick={() => open(account)} className="glass p-4 rounded-2xl flex items-center gap-3 cursor-pointer hover:bg-white/70 transition-colors">
            <div className="flex-1 min-w-0">
              {/* A button for the keyboard. The click is handled by the card. */}
              <h4 className="font-bold text-slate-800 text-sm truncate"><button className="text-left">{account.userId}</button></h4>
              <p className="text-xs text-slate-600 mt-0.5 truncate">{account.name}</p>
            </div>
            <span className="shrink-0 text-[10px] glass-inset text-slate-600 px-2 py-1 rounded-md">{t(ROLES[account.role])}</span>
            <ChevronRight size={16} className="shrink-0 text-slate-500" />
          </div>
        ))}
      </div>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingId ? t('Edit Account') : t('Add Account')}>
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label htmlFor="account-user-id" className="block text-xs font-medium text-slate-600 mb-1">{t('User ID')}</label>
            <input
              id="account-user-id"
              type="text"
              required
              readOnly={!!editingId}
              autoComplete="off"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              value={draft.userId}
              onChange={event => setDraft({ ...draft, userId: event.target.value })}
              className={`w-full p-3 rounded-xl ${editingId ? 'glass-inset text-slate-600' : 'glass-field'}`}
              placeholder={t('e.g. mia')}
            />
          </div>
          <div>
            <label htmlFor="account-name" className="block text-xs font-medium text-slate-600 mb-1">{t('Name')}</label>
            <input id="account-name" type="text" required maxLength={60} autoComplete="off" value={draft.name} onChange={event => setDraft({ ...draft, name: event.target.value })} className="w-full glass-field p-3 rounded-xl" />
          </div>
          <div>
            <label htmlFor="account-password" className="block text-xs font-medium text-slate-600 mb-1">{editingId ? t('New password') : t('Password')}</label>
            {/* Shown as typed, so the admin can pass it on */}
            <input id="account-password" type="text" required={!editingId} autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false} value={draft.password} onChange={event => setDraft({ ...draft, password: event.target.value })} className="w-full glass-field p-3 rounded-xl" />
            <p className="text-xs text-slate-600 mt-1">{editingId ? t('Leave it empty to keep the password. Otherwise use at least 8 characters.') : t('At least 8 characters')}</p>
          </div>
          <div>
            <label htmlFor="account-role" className="block text-xs font-medium text-slate-600 mb-1">{t('Role')}</label>
            <select id="account-role" disabled={isOwn} value={draft.role} onChange={event => setDraft({ ...draft, role: event.target.value as AppUser['role'] })} className="w-full glass-field p-3 rounded-xl disabled:opacity-70">
              <option value="member">{t('Member')}</option>
              <option value="admin">{t('Admin')}</option>
            </select>
            <p className="text-xs text-slate-600 mt-1">{t('Everyone who signs in can see and change the family’s data. Admins can also change accounts.')}</p>
          </div>

          {problem && <p role="alert" className="text-sm font-medium text-red-700">{t(problem)}</p>}

          <div className="flex gap-3 pt-2">
            {editingId && !isOwn && (
              <button type="button" onClick={handleDelete} disabled={isWorking} className="flex-1 bg-red-50 text-red-600 py-3.5 rounded-xl font-bold flex items-center justify-center space-x-2 disabled:opacity-70">
                <Trash2 size={18} />
                <span>{t('Delete')}</span>
              </button>
            )}
            <button type="submit" disabled={isWorking} className="flex-[2] bg-indigo-600 text-white py-3.5 rounded-xl font-bold shadow-lg shadow-indigo-900/20 flex items-center justify-center gap-2 disabled:opacity-70">
              {isWorking && <Loader2 size={18} className="animate-spin" />}
              {t('Save')}
            </button>
          </div>
        </form>
      </Modal>
    </section>
  );
};

export default Accounts;
