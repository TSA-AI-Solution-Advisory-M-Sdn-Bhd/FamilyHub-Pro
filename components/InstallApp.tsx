import React from 'react';
import { Download, Share } from 'lucide-react';
import { useInstallPrompt } from '../hooks/useInstallPrompt';
import { t } from '../services/i18n';

/** Renders nothing once installed, or where the browser cannot install apps. */
const InstallApp: React.FC = () => {
  const { canInstall, install, showIosHint } = useInstallPrompt();

  if (canInstall) {
    return (
      <button
        onClick={install}
        className="w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold py-3 px-4 rounded-xl transition-colors"
      >
        <Download size={18} />{' '}{t('Install app')}
      </button>
    );
  }
  if (showIosHint) {
    return (
      <p className="flex items-center gap-3 bg-indigo-500/10 text-indigo-900 text-xs p-4 rounded-xl">
        <Share size={18} className="shrink-0" />
        {t('To install, tap Share in your browser, then "Add to Home Screen".')}
      </p>
    );
  }
  return null;
};

export default InstallApp;
