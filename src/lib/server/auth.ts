import 'server-only';
import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { promisify } from 'node:util';
import { getStore } from './store';

const COOKIE = 'kyntus_admin';
const SESSION_SECONDS = 12 * 60 * 60;
const MAX_ATTEMPTS = 10;
const WINDOW_SECONDS = 15 * 60;

/**
 * Empreinte scrypt (sel:clé) du mot de passe initial, tiré au hasard sur près de 100 bits :
 * la publier ne permet pas de le retrouver. ADMIN_PASSWORD le remplace sans toucher au code.
 */
const DEFAULT_PASSWORD_HASH =
  '740da55986bc03211d38e28da5ce1a04:5de2044c99f3635810c37dbf54abf7638080bb39515a1641d6b771460069700b';

const derive = promisify(scrypt) as (secret: string, salt: Buffer, length: number) => Promise<Buffer>;
const sha256 = (value: string) => createHash('sha256').update(value).digest();
const sessionKey = (token: string) => `kyntus:session:${sha256(token).toString('hex')}`;

async function checkPassword(password: string): Promise<boolean> {
  const custom = process.env.ADMIN_PASSWORD;
  if (custom) return timingSafeEqual(sha256(password), sha256(custom));
  const [salt = '', key = ''] = DEFAULT_PASSWORD_HASH.split(':');
  return timingSafeEqual(await derive(password, Buffer.from(salt, 'hex'), 32), Buffer.from(key, 'hex'));
}

/** Adresse du client. Sur Vercel, l'en-tête est écrit par la plateforme, pas par le visiteur. */
export async function clientAddress(): Promise<string> {
  const list = await headers();
  const address = list.get('x-real-ip') ?? list.get('x-forwarded-for')?.split(',')[0];
  return address?.trim().slice(0, 64) || 'local';
}

export type LoginResult = 'ok' | 'invalid' | 'limited';

export async function login(username: string, password: string): Promise<LoginResult> {
  const store = getStore();
  const tries = await store.countInWindow(`kyntus:login:${await clientAddress()}`, WINDOW_SECONDS);
  if (tries > MAX_ATTEMPTS) return 'limited';

  const expected = process.env.ADMIN_USERNAME ?? 'admin';
  const goodName = timingSafeEqual(sha256(username.toLowerCase()), sha256(expected.toLowerCase()));
  // Les deux vérifications ont toujours lieu : la durée ne dit pas laquelle a échoué.
  const goodPassword = await checkPassword(password);
  if (!goodName || !goodPassword) return 'invalid';

  const token = randomBytes(32).toString('base64url');
  await store.setWithExpiry(sessionKey(token), '1', SESSION_SECONDS);
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/admin',
    maxAge: SESSION_SECONDS,
  });
  return 'ok';
}

export async function isAdmin(): Promise<boolean> {
  const token = (await cookies()).get(COOKIE)?.value;
  return token ? getStore().exists(sessionKey(token)) : false;
}

/** À appeler en tête de chaque page et de chaque action de l'espace recruteur. */
export async function requireAdmin(): Promise<void> {
  if (!(await isAdmin())) redirect('/admin/connexion');
}

export async function logout(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await getStore().del(sessionKey(token));
  jar.delete({ name: COOKIE, path: '/admin' });
}
