import type { Page } from '@playwright/test';
import { expect, test } from '../fixtures';
import { ACCOUNTS, DEMO_PASSWORD } from '../fixtures/accounts';
import { unique, uniqueEmail } from '../fixtures/test-data';

const SIGN_IN_URL = /\/sign-in$/;
const SIGN_UP_URL = /\/sign-up$/;
const { requester } = ACCOUNTS;

/**
 * Holds back the page's scripts, as a slow connection would. They load when
 * the returned function is called.
 */
async function holdScripts(page: Page): Promise<() => void> {
  let release = () => {};
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route('**/_next/static/**/*.js', async (route) => {
    await held;
    await route.continue();
  });
  return release;
}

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

// Regression tests for BUG-001 (docs/bugs/BUG-001-password-in-url.md). Both
// forms used to send their fields as a GET request, password included, when
// they were submitted before the page's scripts had run.
test.describe('Forms submitted before the page is ready', { tag: '@regression' }, () => {
  test('AUTH-05 the sign-in form never puts the password in the URL', async ({
    visitor,
  }) => {
    const { page, signInPage } = visitor;
    const releaseScripts = await holdScripts(page);

    await page.goto('/sign-in', { waitUntil: 'domcontentloaded' });
    await signInPage.email.fill(requester.email);
    await signInPage.password.fill(DEMO_PASSWORD);

    await test.step('submitting early sends nothing', async () => {
      await signInPage.password.press('Enter');
      await expect(page).toHaveURL(SIGN_IN_URL);
      // force skips Playwright's wait for the button to be enabled, the way
      // an impatient person clicks it anyway.
      await signInPage.submit.click({ force: true });
      await expect(page).toHaveURL(SIGN_IN_URL);
    });

    await test.step('the form works once the scripts arrive', async () => {
      releaseScripts();
      await signInPage.submit.click();
      await expect(page).toHaveURL(/\/tickets$/);
    });
  });

  test('AUTH-06 the sign-up form never puts the password in the URL', async ({
    visitor,
  }) => {
    const { page, signUpPage } = visitor;
    const name = unique('New Person');
    const releaseScripts = await holdScripts(page);

    await page.goto('/sign-up', { waitUntil: 'domcontentloaded' });
    await signUpPage.name.fill(name);
    await signUpPage.email.fill(uniqueEmail());
    await signUpPage.password.fill(DEMO_PASSWORD);

    await test.step('submitting early sends nothing', async () => {
      await signUpPage.password.press('Enter');
      await expect(page).toHaveURL(SIGN_UP_URL);
      await signUpPage.submit.click({ force: true });
      await expect(page).toHaveURL(SIGN_UP_URL);
    });

    await test.step('the form works once the scripts arrive', async () => {
      releaseScripts();
      await signUpPage.submit.click();
      await expect(page).toHaveURL(/\/tickets$/);
      // New accounts start as requesters.
      await expect(visitor.sidebar.userMenu).toContainText(name);
      await expect(visitor.sidebar.userMenu).toContainText('Requester');
    });
  });
});
