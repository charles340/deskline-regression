import { randomUUID } from 'node:crypto';

/**
 * Adds a short random suffix, so data from one test never collides with data
 * from another test or from an earlier run against the same database.
 */
export function unique(label: string): string {
  return `${label} ${randomUUID().slice(0, 8)}`;
}

export function uniqueEmail(): string {
  return `test-${randomUUID().slice(0, 8)}@example.com`;
}
