import { useSyncExternalStore } from 'react';

// Chromium fires beforeinstallprompt once, often before React mounts, so it is
// captured when this module loads.
let installEvent: any = null;
const listeners = new Set<() => void>();
const setInstallEvent = (event: any) => {
  installEvent = event;
  listeners.forEach(listener => listener());
};

window.addEventListener('beforeinstallprompt', event => setInstallEvent(event));
window.addEventListener('appinstalled', () => setInstallEvent(null));

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
};

const isStandalone = window.matchMedia('(display-mode: standalone)').matches || (navigator as any).standalone === true;
const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent)
  || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); // iPadOS reports itself as a Mac

export const useInstallPrompt = () => {
  const canInstall = useSyncExternalStore(subscribe, () => installEvent !== null);

  const install = async () => {
    const event = installEvent;
    if (!event) return;
    setInstallEvent(null); // A prompt event can only be used once
    await event.prompt();
  };

  // iOS has no install prompt: the user has to go through the Share menu
  return { canInstall, install, showIosHint: isIos && !isStandalone };
};
