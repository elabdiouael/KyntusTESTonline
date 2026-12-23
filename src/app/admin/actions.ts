'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { deleteAttempt } from '@/lib/server/attempts';
import { login, logout, requireAdmin, type LoginResult } from '@/lib/server/auth';

export interface LoginState {
  readonly username: string;
  readonly error: string | null;
}

const LOGIN_ERROR: Readonly<Record<Exclude<LoginResult, 'ok'>, string>> = {
  invalid: 'Identifiant ou mot de passe incorrect.',
  limited: 'Trop d’essais. Réessayez dans 15 minutes.',
};

export async function loginAction(_previous: LoginState, form: FormData): Promise<LoginState> {
  const username = String(form.get('username') ?? '').trim().slice(0, 100);
  const password = String(form.get('password') ?? '').slice(0, 200);
  if (!username || !password) {
    return { username, error: 'Saisissez votre identifiant et votre mot de passe.' };
  }
  let result: LoginResult;
  try {
    result = await login(username, password);
  } catch (error) {
    console.error('Connexion impossible', error);
    return { username, error: 'La base de données ne répond pas. Réessayez dans un instant.' };
  }
  if (result !== 'ok') return { username, error: LOGIN_ERROR[result] };
  redirect('/admin');
}

export async function logoutAction(): Promise<void> {
  await logout();
  redirect('/admin/connexion');
}

export async function deleteAttemptAction(id: string): Promise<void> {
  await requireAdmin();
  await deleteAttempt(String(id));
  revalidatePath('/admin');
  redirect('/admin');
}
