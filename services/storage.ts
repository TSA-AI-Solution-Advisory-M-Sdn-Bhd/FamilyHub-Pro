export const STORAGE_FULL_EVENT = 'familyhub:storage-full';

export const loadLocal = <T,>(key: string, fallback: T): T => {
  const stored = window.localStorage.getItem(key);
  return stored !== null ? JSON.parse(stored) : fallback;
};

// setItem throws once the browser's ~5 MB quota is used up. Thrown from an
// effect, that would unmount the whole app, so tell the user instead.
export const saveLocal = (key: string, value: unknown) => {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.error(`Could not save ${key}:`, error);
    window.dispatchEvent(new Event(STORAGE_FULL_EVENT));
  }
};
