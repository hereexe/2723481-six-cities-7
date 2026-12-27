import {scrypt} from 'node:crypto';
import {promisify} from 'node:util';

const deriveKey = promisify(scrypt);
const HASH_LENGTH = 64;

export async function hashPassword(password: string, salt: string): Promise<Buffer> {
  return deriveKey(password, salt, HASH_LENGTH) as Promise<Buffer>;
}
