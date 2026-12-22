import { expect, test as base, type Browser } from '@playwright/test';
import { App } from '../pages/app';
import { DEMO_PASSWORD, authFile, type Role } from './accounts';
import { unique, uniqueEmail } from './test-data';

export type Ticket = { id: string; title: string; description: string };
export type NewUser = { name: string; email: string; app: App };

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
  /**
   * A requester account made for this test alone, with its own signed-in
   * window. Tests that change someone's role use it, so the demo accounts
   * keep their roles.
   */
  newUser: NewUser;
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

  newUser: async ({ browser }, use) => {
    const name = unique('Test User');
    const email = uniqueEmail();
    const context = await browser.newContext();
    // Signing up through the endpoint also signs the new user in. The
    // sign-up form itself is tested in auth.spec.ts.
    const response = await context.request.post('/api/auth/sign-up/email', {
      data: { name, email, password: DEMO_PASSWORD },
    });
    expect(response.status()).toBe(200);
    await use({ name, email, app: new App(await context.newPage()) });
    await context.close();
  },
});

export { expect } from '@playwright/test';
