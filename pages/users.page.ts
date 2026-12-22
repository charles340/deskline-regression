import type { Locator, Page } from '@playwright/test';

/** The Users page, which only admins can open. */
export class UsersPage {
  readonly heading: Locator;
  readonly searchBox: Locator;
  readonly searchButton: Locator;

  constructor(private readonly page: Page) {
    this.heading = page.getByRole('heading', { level: 1 });
    this.searchBox = page.getByRole('searchbox', { name: 'Search users' });
    this.searchButton = page.getByRole('button', { name: 'Search' });
  }

  async goto() {
    await this.page.goto('/admin/users');
  }

  /** The page lists 100 users at most, so tests look a user up by email. */
  async search(text: string) {
    await this.goto();
    await this.searchBox.fill(text);
    await this.searchButton.click();
  }

  row(email: string): Locator {
    return this.page.getByRole('row').filter({ hasText: email });
  }

  /** The role select in a user's row. It saves when it changes. */
  role(name: string): Locator {
    return this.page.getByLabel(`Role for ${name}`);
  }
}
