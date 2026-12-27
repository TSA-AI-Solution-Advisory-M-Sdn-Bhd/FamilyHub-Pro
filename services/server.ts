import { loadLocal } from './storage';

/** True when the site was built with a database. Its address stays on the server, in the functions in api/. */
export const hasDatabase: boolean = __HAS_DATABASE__;

export const TOKEN_KEY = 'fh_auth'; // Proves to the server who is signed in on this device
export const getToken = () => loadLocal<string | null>(TOKEN_KEY, null);

interface Answer<T> {
  /** Null when something went wrong */
  data: T | null;
  /** What the server said is wrong, or "unreachable" */
  error: string | null;
}

let onSignedOut: (error: string) => void = () => {};
/** Called when the server no longer accepts the sign-in of this device */
export const whenSignedOut = (handler: (error: string) => void) => { onSignedOut = handler; };

/** Talks to the functions in api/ */
export const callServer = async <T,>(path: string, method = 'GET', body?: object): Promise<Answer<T>> => {
  const token = getToken();
  try {
    const response = await fetch(path, {
      method,
      headers: { ...(body && { 'Content-Type': 'application/json' }), ...(token && { Authorization: `Bearer ${token}` }) },
      body: body && JSON.stringify(body),
      signal: AbortSignal.timeout(30_000),
    });
    const answer = await response.json();
    if (response.ok) return { data: answer, error: null };
    if (response.status === 401 && token && token === getToken()) onSignedOut(answer.error);
    return { data: null, error: answer.error ?? 'unreachable' };
  } catch {
    return { data: null, error: 'unreachable' }; // Offline, or something other than the app answered
  }
};

// Helpers to map CamelCase (Frontend) <-> Snake_Case (Database)
export const toSnakeCase = (obj: any): any => {
  if (typeof obj !== 'object' || obj === null) return obj;
  if (Array.isArray(obj)) return obj.map(toSnakeCase);
  
  const newObj: any = {};
  for (const key in obj) {
    const snakeKey = key.replace(/[A-Z]/g, letter => `_${letter.toLowerCase()}`);
    newObj[snakeKey] = toSnakeCase(obj[key]);
  }
  return newObj;
};

export const toCamelCase = (obj: any): any => {
  if (typeof obj !== 'object' || obj === null) return obj;
  if (Array.isArray(obj)) return obj.map(toCamelCase);

  const newObj: any = {};
  for (const key in obj) {
    const camelKey = key.replace(/_([a-z])/g, (g) => g[1].toUpperCase());
    newObj[camelKey] = toCamelCase(obj[key]);
  }
  return newObj;
};
