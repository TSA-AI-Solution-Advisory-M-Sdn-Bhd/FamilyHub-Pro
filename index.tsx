import React, { useState } from 'react';
import ReactDOM from 'react-dom/client';
import App, { DEFAULT_SETTINGS } from './App';
import LoginPage from './features/LoginPage';
import { browserLanguage, setLanguage } from './services/i18n';
import { useUser } from './services/session';
import { loadLocal, saveLocal } from './services/storage';
import { supabase } from './services/supabaseClient';
import { AppSettings } from './types';
import './index.css';

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

const Root: React.FC = () => {
  const user = useUser();
  const [language, setChosen] = useState(() => loadLocal('fh_settings', DEFAULT_SETTINGS).language);
  const changeLanguage = (code: string) => {
    saveLocal('fh_settings', { ...loadLocal('fh_settings', DEFAULT_SETTINGS), language: code });
    setChosen(code);
    setLanguage(code).catch(error => console.error(error));
  };

  if (supabase && !user) return <LoginPage language={language} onChangeLanguage={changeLanguage} />;
  return <App key={user?.id} user={user} />;
};

const root = ReactDOM.createRoot(rootElement);
const start = () => root.render(
  <React.StrictMode>
    <Root />
  </React.StrictMode>
);

// With the texts loaded first, the page does not flash in English. If they cannot load, English still works.
const saved = loadLocal<Partial<AppSettings>>('fh_settings', {}).language;
setLanguage(saved ?? browserLanguage()).then(start, error => { console.error(error); start(); });
