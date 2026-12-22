import type { Locator, Page } from '@playwright/test';

export class TicketListPage {
  /** "My tickets" for requesters, "Ticket queue" for agents and admins. */
  readonly heading: Locator;
  readonly searchBox: Locator;
  readonly statusFilter: Locator;
  readonly filterButton: Locator;
  readonly emptyMessage: Locator;

  constructor(private readonly page: Page) {
    this.heading = page.getByRole('heading', { level: 1 });
    this.searchBox = page.getByRole('searchbox', { name: 'Search tickets' });
    this.statusFilter = page.getByLabel('Status');
    this.filterButton = page.getByRole('button', { name: 'Filter' });
    this.emptyMessage = page.getByText('No tickets here');
  }

  async goto() {
    await this.page.goto('/tickets');
  }

  /**
   * Searches tickets in every status. The agent queue hides resolved and
   * closed tickets unless the status filter says otherwise.
   */
  async search(text: string) {
    await this.searchBox.fill(text);
    await this.statusFilter.selectOption('all');
    await this.filterButton.click();
  }

  /** The table row of the ticket with this exact title. */
  row(title: string): Locator {
    return this.page
      .getByRole('row')
      .filter({ has: this.page.getByRole('link', { name: title, exact: true }) });
  }
}
