import React, { useEffect, useState } from 'react';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import LanguageSelect from '../components/LanguageSelect';
import { createFirstAdmin, needsSetup } from '../services/accounts';
import { signIn } from '../services/session';
import { Text, t, useLanguage } from '../services/i18n';

interface LoginPageProps {
  language: string;
  onChangeLanguage: (code: string) => void;
}

const FIELD = 'w-full glass-field p-3 rounded-xl';
const LABEL = 'block text-xs font-medium text-slate-600 mb-1';

/** Signs people in with a user ID. On a new site, it creates the first admin account. */
const LoginPage: React.FC<LoginPageProps> = ({ language, onChangeLanguage }) => {
  useLanguage();
  const [isSetup, setIsSetup] = useState(false);
  const [setupCode, setSetupCode] = useState('');
  const [name, setName] = useState('');
  const [userId, setUserId] = useState('');
  const [password, setPassword] = useState('');
  const [isPasswordShown, setIsPasswordShown] = useState(false);
  const [isWorking, setIsWorking] = useState(false);
  const [problem, setProblem] = useState<Text | null>(null);

  useEffect(() => { void needsSetup().then(setIsSetup); }, []);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setIsWorking(true);
    setProblem(null);
    let failure = isSetup ? await createFirstAdmin(setupCode, { userId, name, password }) : null;
    if (!failure) {
      setIsSetup(false);
      failure = await signIn(userId, password); // On success, the app takes the place of this page
    }
    setProblem(failure);
    setIsWorking(false);
  };

  return (
    <main className="h-dvh overflow-y-auto flex p-4 text-slate-900 font-sans">
      <div className="m-auto w-full max-w-sm">
        <div className="glass-chrome rounded-3xl p-6 sm:p-8">
          <div className="flex items-center gap-3 mb-6">
            <img src="/favicon.svg" alt="" className="w-11 h-11" />
            <p className="font-bold text-slate-800">{t('FamilyHub Pro')}</p>
          </div>
          <h1 className="text-xl font-bold text-slate-800">{isSetup ? t('Create the first account') : t('Sign in')}</h1>
          {isSetup && (
            <p className="text-sm text-slate-700 mt-1">
              {t('This account is the admin, who can add accounts for the rest of the family. The setup code is in the settings of your host.')}
            </p>
          )}

          <form onSubmit={handleSubmit} className="space-y-4 mt-6">
            {isSetup && (
              <>
                <div>
                  <label htmlFor="setup-code" className={LABEL}>{t('Setup code')}</label>
                  <input id="setup-code" type="text" required autoComplete="off" autoCapitalize="none" spellCheck={false} value={setupCode} onChange={event => setSetupCode(event.target.value)} className={FIELD} />
                </div>
                <div>
                  <label htmlFor="name" className={LABEL}>{t('Name')}</label>
                  <input id="name" type="text" required maxLength={60} autoComplete="name" value={name} onChange={event => setName(event.target.value)} className={FIELD} />
                </div>
              </>
            )}
            <div>
              <label htmlFor="user-id" className={LABEL}>{t('User ID')}</label>
              <input id="user-id" type="text" required autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} value={userId} onChange={event => setUserId(event.target.value)} className={FIELD} />
            </div>
            <div>
              <label htmlFor="password" className={LABEL}>{t('Password')}</label>
              <div className="relative">
                <input id="password" type={isPasswordShown ? 'text' : 'password'} required autoComplete={isSetup ? 'new-password' : 'current-password'} autoCapitalize="none" spellCheck={false} value={password} onChange={event => setPassword(event.target.value)} className={`${FIELD} pr-12`} />
                <button type="button" onClick={() => setIsPasswordShown(shown => !shown)} aria-label={isPasswordShown ? t('Hide password') : t('Show password')} className="absolute right-1 top-1/2 -translate-y-1/2 p-2.5 text-slate-600">
                  {isPasswordShown ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {isSetup && <p className="text-xs text-slate-600 mt-1">{t('At least 8 characters')}</p>}
            </div>

            {problem && <p role="alert" className="text-sm font-medium text-red-700">{t(problem)}</p>}

            <button type="submit" disabled={isWorking} className="w-full bg-indigo-600 text-white py-3.5 rounded-xl font-bold shadow-lg shadow-indigo-900/20 flex items-center justify-center gap-2 disabled:opacity-70">
              {isWorking && <Loader2 size={18} className="animate-spin" />}
              {isSetup ? t('Create account') : t('Sign in')}
            </button>
          </form>

          {!isSetup && <p className="text-xs text-slate-600 mt-4">{t('No account, or forgot your password? Ask the admin of your family.')}</p>}
        </div>
        <LanguageSelect value={language} onChange={onChangeLanguage} className="w-fit mx-auto mt-4" />
      </div>
    </main>
  );
};

export default LoginPage;
