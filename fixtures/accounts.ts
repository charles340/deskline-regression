import path from 'node:path';

/**
 * The demo accounts that Deskline's seed script creates. They are listed in
 * the Deskline README, so nothing here is a secret.
 */
export const DEMO_PASSWORD = 'deskline-demo';

export const ACCOUNTS = {
  requester: { name: 'Luka Novak', email: 'luka@example.com' },
  agent: { name: 'Ana Horvat', email: 'ana@example.com' },
  admin: { name: 'Admin', email: 'admin@example.com' },
} as const;

export type Role = keyof typeof ACCOUNTS;

/** Where tests/auth.setup.ts saves a role's cookies. The folder is git-ignored. */
export function authFile(role: Role): string {
  return path.join(__dirname, '..', '.auth', `${role}.json`);
}
