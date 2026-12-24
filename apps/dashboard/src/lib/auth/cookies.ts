import type { NextResponse } from 'next/server';
import {
  IDLE_SECONDS, OWNER_COOKIE, PANELS_COOKIE, SESSIONS, SIGNED_OUT_SECONDS, accessCookie, cookieBase, phoneCookie, refreshCookie,
  signedOutCode, signedOutCookie, type Session,
} from '../session';
import type { Tokens } from './backend';

// Access cookie expires a minute early, so the middleware refreshes before the API answers ACCESS_TOKEN_EXPIRED.
export function writeTokens(res: NextResponse, panel: Session, t: Tokens) {
  res.cookies.set(accessCookie(panel), t.accessToken, { ...cookieBase, maxAge: Math.max(60, t.accessTokenExpiresInSeconds - 60) });
  res.cookies.set(refreshCookie(panel), t.refreshToken, { ...cookieBase, maxAge: t.refreshTokenExpiresInSeconds });
}

/** (Re)sets the idle-timeout cookie: 12 h after the last request, every session is closed. */
export function writePanels(res: NextResponse, panels: Session[]) {
  res.cookies.set(PANELS_COOKIE, panels.join(','), { ...cookieBase, maxAge: IDLE_SECONDS });
}

export function writeSignIn(res: NextResponse, panel: Session, t: Tokens, principal: { phone: string; userId: string }, current: Session[]) {
  writeTokens(res, panel, t);
  res.cookies.delete(signedOutCookie(panel));
  res.cookies.set(phoneCookie(panel), principal.phone, { ...cookieBase, maxAge: t.refreshTokenExpiresInSeconds });
  if (panel === 'customer') res.cookies.set(OWNER_COOKIE, principal.userId, { ...cookieBase, maxAge: t.refreshTokenExpiresInSeconds });
  writePanels(res, [...new Set([...current, panel])]);
}

export function clearPanel(res: NextResponse, panel: Session) {
  for (const name of [accessCookie(panel), refreshCookie(panel), phoneCookie(panel)]) res.cookies.delete(name);
  if (panel === 'customer') res.cookies.delete(OWNER_COOKIE);
}

export function clearAll(res: NextResponse) {
  SESSIONS.forEach((p) => clearPanel(res, p));
  res.cookies.delete(PANELS_COOKIE);
}

/** Remembers that the API ended `panel`'s session because of the account (session.ts `signedOutCookie`); other codes are not kept. */
export function writeSignedOut(res: NextResponse, panel: Session, code: string) {
  const kept = signedOutCode(code);
  if (kept) res.cookies.set(signedOutCookie(panel), kept, { ...cookieBase, maxAge: SIGNED_OUT_SECONDS });
}
