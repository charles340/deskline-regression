import { expect, test } from '../fixtures';

test.describe('Permissions', { tag: '@regression' }, () => {
  test(
    'PERM-01 a requester does not see internal notes',
    { tag: '@smoke' },
    async ({ agent, requester, ticket }) => {
      const note = 'Internal: third printer fault for this desk this year.';
      const reply = 'We are looking into it and will update you today.';

      await test.step('an agent adds a note and then a reply', async () => {
        await agent.ticketPage.goto(ticket.id);
        await agent.ticketPage.sendReply(note, { internal: true });
        await expect(agent.ticketPage.message(note)).toBeVisible();
        await agent.ticketPage.sendReply(reply);
        await expect(agent.ticketPage.message(reply)).toBeVisible();
      });

      const { ticketPage, page } = requester;
      await page.reload();
      // The reply was written after the note. Once the reply shows, the page
      // is up to date, so a missing note is not just a slow page.
      await expect(ticketPage.message(reply)).toBeVisible();
      await expect(ticketPage.conversation.getByRole('article')).toHaveCount(2);
      await expect(page.getByText(note)).toHaveCount(0);
      await expect(ticketPage.internalNote).toBeHidden();

      await test.step('the note is not in the HTML the server sends', async () => {
        const response = await page.request.get(`/tickets/${ticket.id}`);
        const html = await response.text();
        expect(html).toContain(reply);
        expect(html).not.toContain(note);
      });
    },
  );

  test("PERM-02 a requester cannot open or list another person's ticket", async ({
    newUser,
    ticket,
  }) => {
    const { page, ticketList } = newUser.app;

    await page.goto(`/tickets/${ticket.id}`);
    await expect(page.getByText('This page could not be found.')).toBeVisible();
    await expect(page.getByText(ticket.title)).toHaveCount(0);

    await ticketList.goto();
    await ticketList.search(ticket.title);
    await expect(ticketList.emptyMessage).toBeVisible();
  });

  test('PERM-03 a requester is kept out of the staff pages', async ({
    requester,
  }) => {
    const { page, sidebar, ticketList, kb } = requester;

    // "vpn" is an article from the demo data.
    for (const path of ['/dashboard', '/admin/users', '/kb/new', '/kb/vpn/edit']) {
      await test.step(`${path} leads back to My tickets`, async () => {
        await page.goto(path);
        await expect(page).toHaveURL(/\/tickets$/);
        await expect(ticketList.heading).toHaveText('My tickets');
      });
    }

    await test.step('the links to those pages are not offered', async () => {
      await expect(sidebar.link('Knowledge base')).toBeVisible();
      await expect(sidebar.link('Dashboard')).toBeHidden();
      await expect(sidebar.link('Users')).toBeHidden();

      await kb.goto();
      await expect(kb.heading).toHaveText('Knowledge base');
      await expect(kb.newArticle).toBeHidden();
    });
  });

  test('PERM-04 an agent is kept out of the Users page', async ({ agent }) => {
    const { page, sidebar, ticketList } = agent;

    await page.goto('/admin/users');

    await expect(page).toHaveURL(/\/tickets$/);
    await expect(ticketList.heading).toHaveText('Ticket queue');
    await expect(sidebar.link('Dashboard')).toBeVisible();
    await expect(sidebar.link('Users')).toBeHidden();
  });
});
