/**
 * Server memory of an explicit sign-out.
 *
 * The preview can keep serving a user from the session cookie cache, or mint
 * the gate identity again on the next `/get-session`, even after the DB row is
 * gone. Remembering who signed out — on globalThis so a dev reload of this
 * module does not forget them — lets that request stay signed out.
 */

type Registry = { users: Set<string>; gates: Set<string> };

const KEY = "__showmycardSignedOut__";

function registry(): Registry {
  const holder = globalThis as typeof globalThis & { [KEY]?: Registry };
  holder[KEY] ??= { users: new Set(), gates: new Set() };
  return holder[KEY];
}

export function rememberSignedOutUser(userId: string | null | undefined): void {
  if (userId) registry().users.add(userId);
}

export function rememberSignedOutGate(sub: string | null | undefined): void {
  if (sub) registry().gates.add(sub);
}

export function forgetSignedOutUser(userId: string | null | undefined): void {
  if (userId) registry().users.delete(userId);
}

export function forgetSignedOutGate(sub: string | null | undefined): void {
  if (sub) registry().gates.delete(sub);
}

export function userIsSignedOut(userId: string | null | undefined): boolean {
  return Boolean(userId && registry().users.has(userId));
}

export function gateIsSignedOut(sub: string | null | undefined): boolean {
  return Boolean(sub && registry().gates.has(sub));
}
