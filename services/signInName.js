// Used by the app and by api/users.js, so both turn a name into the same address.

export const MIN_PASSWORD = 8;
export const MAX_NAME = 60;

/** The name as it is saved and shown, without stray spaces */
export const tidyName = name => name.normalize('NFKC').trim().replace(/\s+/g, ' ');

/**
 * Supabase signs people in by email address, and a name can hold letters that an address cannot. So the address is made
 * from a hash of the name, in which capitals make no difference. Nobody sees it, and no mail is sent to it.
 */
export const emailOf = async name => {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(tidyName(name).toLowerCase()));
  const hex = [...new Uint8Array(hash)].map(byte => byte.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 40)}@users.familyhub.internal`;
};
