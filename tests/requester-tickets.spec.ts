import { randomInt } from 'node:crypto';
import { expect, test } from '../fixtures';
import { ACCOUNTS } from '../fixtures/accounts';
import { unique } from '../fixtures/test-data';

const { requester: luka } = ACCOUNTS;

test.describe('Requester tickets', { tag: '@regression' }, () => {
  test(
    'REQ-01 a new ticket opens with status New and is listed in My tickets',
    { tag: '@smoke' },
    async ({ requester }) => {
      const { newTicketPage, ticketPage, ticketList } = requester;
      const title = unique('Monitor flickers');
      const description = 'The external monitor flickers every few seconds.';

      await newTicketPage.create({
        title,
        description,
        category: 'hardware',
        priority: 'high',
      });

      await expect(ticketPage.heading).toHaveText(title);
      await expect(ticketPage.badge('New')).toBeVisible();
      await expect(ticketPage.badge('High')).toBeVisible();
      await expect(ticketPage.message(description)).toContainText(luka.name);
      await expect(ticketPage.activity).toContainText(
        `${luka.name} opened the ticket`,
      );

      await ticketList.goto();
      await ticketList.search(title);
      await expect(
        ticketList.row(title).getByRole('cell', { name: 'New', exact: true }),
      ).toBeVisible();
    },
  );

  test('REQ-02 a title under 5 characters is rejected', async ({
    requester,
  }) => {
    const { newTicketPage, ticketList, page } = requester;
    // "Z" and three digits: too short to be accepted, and not part of any
    // other ticket's text, so the search below can only find this one.
    const shortTitle = `Z${randomInt(100, 1000)}`;
    const description = 'This description is long enough to be accepted.';

    await newTicketPage.goto();
    await newTicketPage.fill({
      title: shortTitle,
      description,
      category: 'network',
      priority: 'urgent',
    });
    await newTicketPage.submit.click();

    await expect(newTicketPage.title).toHaveAccessibleDescription(
      'Give the ticket a short title (at least 5 characters).',
    );
    await expect(page).toHaveURL(/\/tickets\/new$/);

    // BUG-002: the form used to come back empty after a rejection.
    await test.step('the form keeps what was typed', async () => {
      await expect(newTicketPage.title).toHaveValue(shortTitle);
      await expect(newTicketPage.description).toHaveValue(description);
      await expect(newTicketPage.category).toHaveValue('network');
      await expect(newTicketPage.priority).toHaveValue('urgent');
    });

    await test.step('no ticket was created', async () => {
      await ticketList.goto();
      await ticketList.search(shortTitle);
      await expect(ticketList.emptyMessage).toBeVisible();
    });
  });

  test('REQ-03 a reply is added to the conversation', async ({
    requester,
    ticket,
  }) => {
    const { ticketPage } = requester;
    const reply = 'It also fails when I print from my phone.';
    await expect(ticketPage.heading).toHaveText(ticket.title);

    await ticketPage.sendReply(reply);

    await expect(ticketPage.message(reply)).toContainText(luka.name);
    await expect(ticketPage.reply).toHaveValue('');
    // A requester's reply leaves a new ticket's status alone.
    await expect(ticketPage.badge('New')).toBeVisible();
  });

  // BUG-002: a rejected reply used to be wiped from the box.
  test('REQ-04 a reply over 5000 characters is rejected and kept in the box', async ({
    requester,
    ticket,
  }) => {
    const { ticketPage, page } = requester;
    const tooLong = 'x'.repeat(5001);
    await expect(ticketPage.heading).toHaveText(ticket.title);

    await ticketPage.sendReply(tooLong);

    await expect(
      page.getByText('Keep replies under 5000 characters.'),
    ).toBeVisible();
    await expect(ticketPage.reply).toHaveValue(tooLong);

    await test.step('a shorter reply is then accepted and the box empties', async () => {
      const reply = 'Shortened: it fails on every double-sided print.';
      await ticketPage.sendReply(reply);
      await expect(ticketPage.message(reply)).toBeVisible();
      await expect(ticketPage.reply).toHaveValue('');
    });
  });

  test('REQ-05 closing a ticket removes the reply box', async ({
    requester,
    ticket,
  }) => {
    const { ticketPage } = requester;
    await expect(ticketPage.heading).toHaveText(ticket.title);

    await ticketPage.closeTicket.click();

    await expect(ticketPage.badge('Closed')).toBeVisible();
    await expect(ticketPage.activity).toContainText(
      `${luka.name} changed status to Closed`,
    );
    await expect(ticketPage.closedNotice).toBeVisible();
    await expect(ticketPage.reply).toBeHidden();
    // A requester can reopen a resolved ticket, but not one that is closed.
    await expect(ticketPage.reopenTicket).toBeHidden();
    await expect(ticketPage.closeTicket).toBeHidden();
  });

  test('REQ-06 a resolved ticket can be reopened', async ({
    requester,
    agent,
    ticket,
  }) => {
    await test.step('an agent resolves the ticket', async () => {
      await agent.ticketPage.goto(ticket.id);
      await agent.ticketPage.status.selectOption('resolved');
      await expect(agent.ticketPage.activity).toContainText(
        'changed status to Resolved',
      );
    });

    const { ticketPage } = requester;
    await requester.page.reload();
    await expect(ticketPage.badge('Resolved')).toBeVisible();

    await ticketPage.reopenTicket.click();

    await expect(ticketPage.badge('Open')).toBeVisible();
    await expect(ticketPage.activity).toContainText(
      `${luka.name} changed status to Open`,
    );
    await expect(ticketPage.reply).toBeVisible();
  });
});
