// Used by the app and by the server functions in api/.

export const MIN_PASSWORD = 8;
export const MAX_NAME = 60;

/** The name as it is saved and shown, without stray spaces */
export const tidyName = name => name.normalize('NFKC').trim().replace(/\s+/g, ' ');
