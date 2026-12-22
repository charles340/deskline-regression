import { expect, test } from '../fixtures';
import { ACCOUNTS, SECOND_AGENT } from '../fixtures/accounts';

const { agent: ana } = ACCOUNTS;

test.describe('Agent work on a ticket', { tag: '@regression' }, () => {
  test(
    'AGT-01 changing the status updates the badge and the activity log',
    { tag: '@smoke' },
    async ({ agent, requester, ticket }) => {
      const { ticketPage } = agent;
      await ticketPage.goto(ticket.id);
      await expect(ticketPage.status).toHaveValue('new');

      await ticketPage.status.selectOption('pending');

      await expect(ticketPage.badge('Pending')).toBeVisible();
      await expect(ticketPage.activity).toContainText(
        `${ana.name} changed status to Pending`,
      );
      // The select lists the current status and where the ticket can go
      // next. A pending ticket cannot go back to New.
      await expect(ticketPage.status.getByRole('option')).toHaveText([
        'Pending',
        'Open',
        'Resolved',
        'Closed',
      ]);

      await test.step('the requester sees the new status', async () => {
        await requester.page.reload();
        await expect(requester.ticketPage.badge('Pending')).toBeVisible();
      });
    },
  );

  test('AGT-02 changing the priority moves the deadline', async ({
    agent,
    ticket,
  }) => {
    const { ticketPage } = agent;
    await ticketPage.goto(ticket.id);
    await expect(ticketPage.badge('Normal')).toBeVisible();
    // A normal ticket is due 24 hours after it was opened.
    await expect(ticketPage.sla).toHaveText(/^23h \d+m left$/);

    await ticketPage.priority.selectOption('urgent');

    await expect(ticketPage.badge('Urgent')).toBeVisible();
    await expect(ticketPage.activity).toContainText(
      `${ana.name} changed priority from normal to urgent`,
    );
    // An urgent ticket is due 4 hours after it was opened.
    await expect(ticketPage.sla).toHaveText(/^3h \d+m left$/);
  });

  test('AGT-03 a ticket can be assigned, passed on and unassigned', async ({
    agent,
    requester,
    ticket,
  }) => {
    const { ticketPage } = agent;
    await ticketPage.goto(ticket.id);
    await expect(requester.ticketPage.detail('Assignee')).toHaveText(
      'Not assigned yet',
    );

    await test.step('the agent takes the ticket', async () => {
      await ticketPage.assignee.selectOption({ label: `${ana.name} (me)` });
      await expect(ticketPage.activity).toContainText(
        `${ana.name} assigned it to ${ana.name}`,
      );
      await requester.page.reload();
      await expect(requester.ticketPage.detail('Assignee')).toHaveText(
        ana.name,
      );
    });

    await test.step('the agent passes it to a colleague', async () => {
      await ticketPage.assignee.selectOption({ label: SECOND_AGENT.name });
      await expect(ticketPage.activity).toContainText(
        `${ana.name} assigned it to ${SECOND_AGENT.name}`,
      );
      await requester.page.reload();
      await expect(requester.ticketPage.detail('Assignee')).toHaveText(
        SECOND_AGENT.name,
      );
    });

    await test.step('the agent puts it back in the queue', async () => {
      await ticketPage.assignee.selectOption({ label: 'Unassigned' });
      await expect(ticketPage.activity).toContainText(
        `${ana.name} unassigned it`,
      );
      await requester.page.reload();
      await expect(requester.ticketPage.detail('Assignee')).toHaveText(
        'Not assigned yet',
      );
    });
  });

  test('AGT-04 an internal note is marked and shown to other staff', async ({
    agent,
    admin,
    ticket,
  }) => {
    const { ticketPage } = agent;
    const note = 'Same fault as last month. The print server needs a restart.';
    await ticketPage.goto(ticket.id);

    await ticketPage.sendReply(note, { internal: true });

    const message = ticketPage.message(note);
    await expect(message).toContainText('Internal note');
    await expect(message).toContainText(ana.name);
    await expect(ticketPage.reply).toHaveValue('');
    await expect(ticketPage.internalNote).not.toBeChecked();
    // A note does not count as an answer to the requester: the ticket stays
    // New and is still waiting for its first reply.
    await expect(ticketPage.badge('New')).toBeVisible();
    await expect(ticketPage.detail('First reply')).toHaveText('Waiting');

    await test.step('the admin can read the note', async () => {
      await admin.ticketPage.goto(ticket.id);
      await expect(admin.ticketPage.message(note)).toContainText(
        'Internal note',
      );
    });
  });
});
