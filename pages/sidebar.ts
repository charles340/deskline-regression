import type { Locator, Page } from '@playwright/test';

/** The left column on every signed-in page: navigation links and the user menu. */
export class Sidebar {
  private readonly root: Locator;
  /**
   * The only button in the sidebar. Its text is the user's initials, name and
   * role, for example "LN Luka Novak Requester".
   */
  readonly userMenu: Locator;

  constructor(private readonly page: Page) {
    this.root = page.getByRole('complementary');
    this.userMenu = this.root.getByRole('button');
  }

  link(name: string): Locator {
    return this.root
      .getByRole('navigation')
      .getByRole('link', { name, exact: true });
  }

  async signOut() {
    await this.userMenu.click();
    await this.page.getByRole('menuitem', { name: 'Sign out' }).click();
  }
}
