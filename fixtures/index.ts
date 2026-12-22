import { test as base, type Browser } from '@playwright/test';
import { App } from '../pages/app';
import { authFile, type Role } from './accounts';
import { unique } from './test-data';

export type Ticket = { id: string; title: string; description: string };

type Fixtures = {
  /** A browser window that is not signed in. */
  visitor: App;
  /** Signed in as the demo requester, Luka Novak. */
  requester: App;
  /** Signed in as the demo agent, Ana Horvat. */
  agent: App;
  /** Signed in as the demo admin. */
  admin: App;
  /**
   * A new ticket filed by the demo requester for this test alone. The
   * requester's window is left on the ticket's page.
   */
  ticket: Ticket;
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

  ticket: async ({ requester }, use) => {
    const title = unique('Printer is offline');
    const description =
      'The printer by the kitchen has shown as offline since this morning.';
    const id = await requester.newTicketPage.create({ title, description });
    await use({ id, title, description });
  },
});

export { expect } from '@playwright/test';
