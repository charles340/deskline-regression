import type { Locator, Page } from '@playwright/test';

export class TicketListPage {
  /** "My tickets" for requesters, "Ticket queue" for agents and admins. */
  readonly heading: Locator;

  constructor(private readonly page: Page) {
    this.heading = page.getByRole('heading', { level: 1 });
  }

  async goto() {
    await this.page.goto('/tickets');
  }
}
