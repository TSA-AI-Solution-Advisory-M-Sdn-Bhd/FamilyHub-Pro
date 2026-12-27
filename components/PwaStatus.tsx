import React, { useEffect, useState } from 'react';
import { HardDrive, WifiOff } from 'lucide-react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { useOnline } from '../hooks/useOnline';
import { STORAGE_FULL_EVENT } from '../services/storage';
import { t } from '../services/i18n';

const PwaStatus: React.FC = () => {
  const online = useOnline();
  const [storageFull, setStorageFull] = useState(false);
  const { needRefresh: [needRefresh, setNeedRefresh], updateServiceWorker } = useRegisterSW();

  useEffect(() => {
    const onStorageFull = () => setStorageFull(true);
    window.addEventListener(STORAGE_FULL_EVENT, onStorageFull);
    return () => window.removeEventListener(STORAGE_FULL_EVENT, onStorageFull);
  }, []);

  return (
    <div role="status">
      {!online && (
        <p className="flex items-center justify-center gap-2 bg-slate-800 text-white text-xs py-2 px-4">
          <WifiOff size={14} className="shrink-0" /> <span>{t('You’re offline. Changes are saved on this device.')}</span>
        </p>
      )}
      {storageFull && (
        <p className="flex items-center justify-center gap-2 bg-amber-100 text-amber-900 text-xs py-2 px-4">
          <HardDrive size={14} className="shrink-0" /> <span>{t('Browser storage is full, so your latest change was not saved. Delete some items with photos.')}</span>
          <button onClick={() => setStorageFull(false)} className="font-bold underline">{t('Dismiss')}</button>
        </p>
      )}
      {needRefresh && (
        <div className="flex items-center justify-center gap-4 bg-indigo-600 text-white text-xs py-2 px-4">
          {t('A new version is available.')}
          <button onClick={() => updateServiceWorker()} className="font-bold underline">{t('Update')}</button>
          <button onClick={() => setNeedRefresh(false)} className="opacity-80">{t('Later')}</button>
        </div>
      )}
    </div>
  );
};

export default PwaStatus;
