import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const hash = (password, salt) =>
  promisify(scrypt)(password.normalize('NFKC'), salt, 32, { N: 32_768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 });

export const hashPassword = async password => {
  const salt = randomBytes(16);
  return `${salt.toString('base64url')}.${(await hash(password, salt)).toString('base64url')}`;
};

// For a name that does not exist, so that the answer takes as long as for one that does
const NOBODY = `${'A'.repeat(22)}.${'A'.repeat(43)}`;

export const isPassword = async (password, saved = NOBODY) => {
  const [salt, expected] = saved.split('.').map(part => Buffer.from(part, 'base64url'));
  return timingSafeEqual(await hash(password, salt), expected);
};
