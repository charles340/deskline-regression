import type { Locator, Page } from '@playwright/test';

export type NewTicket = {
  title: string;
  description: string;
  category?: 'hardware' | 'software' | 'network' | 'account' | 'other';
  priority?: 'low' | 'normal' | 'high' | 'urgent';
};

export class NewTicketPage {
  readonly title: Locator;
  readonly category: Locator;
  readonly priority: Locator;
  readonly description: Locator;
  readonly submit: Locator;

  constructor(private readonly page: Page) {
    this.title = page.getByLabel('Title');
    this.category = page.getByLabel('Category');
    this.priority = page.getByLabel('Priority');
    this.description = page.getByLabel('What happened?');
    this.submit = page.getByRole('button', { name: 'Submit ticket' });
  }

  async goto() {
    await this.page.goto('/tickets/new');
  }

  async fill(ticket: NewTicket) {
    await this.title.fill(ticket.title);
    await this.description.fill(ticket.description);
    if (ticket.category) await this.category.selectOption(ticket.category);
    if (ticket.priority) await this.priority.selectOption(ticket.priority);
  }

  /** Files a ticket and waits for its page to open. Returns the ticket's id. */
  async create(ticket: NewTicket): Promise<string> {
    await this.goto();
    await this.fill(ticket);
    await this.submit.click();
    await this.page.waitForURL(/\/tickets\/[0-9a-f-]{36}$/);
    return new URL(this.page.url()).pathname.split('/').pop()!;
  }
}
