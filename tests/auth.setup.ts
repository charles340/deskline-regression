import { expect, test as setup } from '@playwright/test';
import {
  ACCOUNTS,
  DEMO_PASSWORD,
  authFile,
  type Role,
} from '../fixtures/accounts';

// Signs in each demo account once, through the sign-in endpoint, and saves
// its cookies. Tests then start already signed in. The sign-in form itself is
// tested in auth.spec.ts.
for (const role of Object.keys(ACCOUNTS) as Role[]) {
  setup(`sign in as ${role}`, async ({ request }) => {
    const response = await request.post('/api/auth/sign-in/email', {
      data: { email: ACCOUNTS[role].email, password: DEMO_PASSWORD },
    });
    expect(response.status()).toBe(200);

    await request.storageState({ path: authFile(role) });
  });
}
