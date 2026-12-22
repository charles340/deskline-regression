import { test as base, type Browser } from '@playwright/test';
import { App } from '../pages/app';
import { authFile, type Role } from './accounts';

type Fixtures = {
  /** A browser window that is not signed in. */
  visitor: App;
  /** Signed in as the demo requester, Luka Novak. */
  requester: App;
  /** Signed in as the demo agent, Ana Horvat. */
  agent: App;
  /** Signed in as the demo admin. */
  admin: App;
};

/**
 * Opens a separate browser context with one role's saved cookies. A test that
 * asks for two roles gets two windows, one per person.
 */
async function signedIn(
  browser: Browser,
  role: Role,
  use: (app: App) => Promise<void>,
) {
  const context = await browser.newContext({ storageState: authFile(role) });
  await use(new App(await context.newPage()));
  await context.close();
}

export const test = base.extend<Fixtures>({
  visitor: async ({ page }, use) => use(new App(page)),
  requester: async ({ browser }, use) => signedIn(browser, 'requester', use),
  agent: async ({ browser }, use) => signedIn(browser, 'agent', use),
  admin: async ({ browser }, use) => signedIn(browser, 'admin', use),
});

export { expect } from '@playwright/test';
