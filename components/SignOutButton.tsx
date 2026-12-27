import React from 'react';
import { LogOut } from 'lucide-react';
import { signOut, useUser } from '../services/session';
import { t } from '../services/i18n';

/** Who is signed in, with a way out. Renders nothing where nobody signs in. */
const SignOutButton: React.FC = () => {
  const user = useUser();
  if (!user) return null;
  return (
    <div className="flex items-center justify-between gap-3 glass-inset rounded-xl py-2 pl-3 pr-2">
      <div className="min-w-0">
        <p className="text-sm font-medium text-slate-800 truncate">{user.name}</p>
        <p className="text-xs text-slate-600 truncate">{user.userId}</p>
      </div>
      <button onClick={() => void signOut()} className="shrink-0 flex items-center gap-1.5 text-xs font-medium text-indigo-700 glass-raised px-3 py-2 rounded-lg">
        <LogOut size={14} />{t('Sign out')}
      </button>
    </div>
  );
};

export default SignOutButton;
