import { cookies } from 'next/headers';
import { accessCookie } from '@/lib/session';
import { staffBackend } from './backend';
import type { Me } from './types';

/**
 * The signed-in admin's permissions for the layout (menu and route guard), or null when they cannot be read (API down,
 * no access token yet, NOT_IMPLEMENTED before #111): then every item shows and the API refuses what is not allowed.
 */
export async function adminMe(lang: string): Promise<Me | null> {
  const token = (await cookies()).get(accessCookie('admin'))?.value;
  if (!token) return null;
  try {
    const r = await staffBackend().me(token, lang);
    return r.ok ? r.data : null;
  } catch {
    return null;
  }
}
