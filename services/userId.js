// Used by the app and by api/users.js, so both turn a user ID into the same address.

/** Letters and numbers, with single dots, dashes or underscores in between */
export const isUserId = userId => /^[a-z0-9]+([._-][a-z0-9]+)*$/i.test(userId) && userId.length >= 3 && userId.length <= 32;

export const MIN_PASSWORD = 8;

/** Supabase signs people in by email address. Nobody sees this one, and no mail is sent to it. */
export const emailOf = userId => `${userId.trim().toLowerCase()}@users.familyhub.internal`;
