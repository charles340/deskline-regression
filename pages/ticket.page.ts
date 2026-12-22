import type { Locator, Page } from '@playwright/test';

export class TicketPage {
  readonly heading: Locator;
  /** The description and every reply, oldest first. */
  readonly conversation: Locator;
  /** The log of who opened the ticket and who changed what. */
  readonly activity: Locator;

  readonly reply: Locator;
  readonly internalNote: Locator;
  readonly send: Locator;
  /** Shown in place of the reply box once a ticket is closed. */
  readonly closedNotice: Locator;

  // Requesters change status with buttons.
  readonly closeTicket: Locator;
  readonly reopenTicket: Locator;

  // Agents and admins get three selects. Each one saves when it changes.
  readonly status: Locator;
  readonly priority: Locator;
  readonly assignee: Locator;

  private readonly header: Locator;

  constructor(private readonly page: Page) {
    this.heading = page.getByRole('heading', { level: 1 });
    this.conversation = page.getByRole('region', { name: 'Conversation' });
    this.activity = page.getByRole('region', { name: 'Activity' });

    this.reply = page.getByLabel('Reply');
    this.internalNote = page.getByLabel('Internal note');
    this.send = page.getByRole('button', { name: 'Send' });
    this.closedNotice = page.getByText('This ticket is closed.');

    this.closeTicket = page.getByRole('button', { name: 'Close ticket' });
    this.reopenTicket = page.getByRole('button', { name: 'Reopen ticket' });

    this.status = page.getByLabel('Status');
    this.priority = page.getByLabel('Priority');
    this.assignee = page.getByLabel('Assignee');

    // The page header holds the ticket number, the badges and the title. It
    // has no role of its own, so it is found through the title inside it.
    this.header = page.locator('header').filter({ has: this.heading });
  }

  async goto(id: string) {
    await this.page.goto(`/tickets/${id}`);
  }

  /** A status or priority badge next to the ticket number, for example "New". */
  badge(label: string): Locator {
    return this.header.getByText(label, { exact: true });
  }

  /** Time left before the ticket is due, for example "3h 59m left". */
  get sla(): Locator {
    return this.header.getByText(/ left$| overdue$|^SLA (met|missed)$/);
  }

  /**
   * A value from the details list in the side column, for example
   * detail('Assignee'). HTML does not link a term in a list like this to its
   * value, so the value is found as the element that follows the term.
   */
  detail(term: string): Locator {
    return this.page
      .getByRole('term')
      .filter({ hasText: new RegExp(`^${term}$`) })
      .locator('xpath=following-sibling::dd[1]');
  }

  /** One message in the conversation, found by its text. */
  message(text: string): Locator {
    return this.conversation.getByRole('article').filter({ hasText: text });
  }

  async sendReply(text: string, options: { internal?: boolean } = {}) {
    await this.reply.fill(text);
    if (options.internal) await this.internalNote.check();
    await this.send.click();
  }
}
