import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { browserLanguage, setLanguage } from './services/i18n';
import { loadLocal } from './services/storage';
import { AppSettings } from './types';
import './index.css';

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

const root = ReactDOM.createRoot(rootElement);
const start = () => root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

// With the texts loaded first, the page does not flash in English. If they cannot load, English still works.
const saved = loadLocal<Partial<AppSettings>>('fh_settings', {}).language;
setLanguage(saved ?? browserLanguage()).then(start, error => { console.error(error); start(); });
