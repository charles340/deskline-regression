import { expect, test } from '../fixtures';
import { ACCOUNTS, DEMO_PASSWORD } from '../fixtures/accounts';

const SIGN_IN_URL = /\/sign-in$/;
const { requester } = ACCOUNTS;

// These tests use the sign-in form. Every other spec starts from the cookies
// that auth.setup.ts saved.
test.describe('Sign-in and sign-out', { tag: '@regression' }, () => {
  test(
    'AUTH-01 a valid password opens My tickets',
    { tag: '@smoke' },
    async ({ visitor }) => {
      await visitor.signInPage.goto();
      await visitor.signInPage.signIn(requester.email, DEMO_PASSWORD);

      await expect(visitor.page).toHaveURL(/\/tickets$/);
      await expect(visitor.ticketList.heading).toHaveText('My tickets');
      await expect(visitor.sidebar.userMenu).toContainText(requester.name);
      await expect(visitor.sidebar.userMenu).toContainText('Requester');
    },
  );

  test('AUTH-02 a wrong password shows an error and stays on the sign-in page', async ({
    visitor,
  }) => {
    await visitor.signInPage.goto();
    await visitor.signInPage.signIn(requester.email, 'not-the-password');

    await expect(visitor.signInPage.error).toHaveText(
      'Invalid email or password',
    );
    await expect(visitor.page).toHaveURL(SIGN_IN_URL);

    // No session was created, so a protected page still sends them back.
    await visitor.ticketList.goto();
    await expect(visitor.page).toHaveURL(SIGN_IN_URL);
  });

  test('AUTH-03 sign out ends the session', async ({ visitor, browser }) => {
    // Signs in through the form to get a session of its own. Signing out with
    // the saved cookies would end the session the other tests share.
    await visitor.signInPage.goto();
    await visitor.signInPage.signIn(requester.email, DEMO_PASSWORD);
    await expect(visitor.ticketList.heading).toHaveText('My tickets');
    const cookiesBeforeSignOut = await visitor.page.context().storageState();

    await visitor.sidebar.signOut();
    await expect(visitor.page).toHaveURL(SIGN_IN_URL);

    await test.step('the browser no longer has access', async () => {
      await visitor.ticketList.goto();
      await expect(visitor.page).toHaveURL(SIGN_IN_URL);
    });

    await test.step('a copy of the old cookie no longer works', async () => {
      const context = await browser.newContext({
        storageState: cookiesBeforeSignOut,
      });
      const page = await context.newPage();
      await page.goto('/tickets');
      await expect(page).toHaveURL(SIGN_IN_URL);
      await context.close();
    });
  });

  test('AUTH-04 a signed-out visitor is sent to the sign-in page', async ({
    visitor,
  }) => {
    const protectedPaths = [
      '/tickets',
      '/tickets/new',
      '/dashboard',
      '/kb',
      '/admin/users',
    ];

    for (const path of protectedPaths) {
      await test.step(path, async () => {
        await visitor.page.goto(path);
        await expect(visitor.page).toHaveURL(SIGN_IN_URL);
      });
    }
  });
});
