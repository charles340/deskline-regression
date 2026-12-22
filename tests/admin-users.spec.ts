import { expect, test } from '../fixtures';
import { ACCOUNTS } from '../fixtures/accounts';

const { admin: adminAccount } = ACCOUNTS;

test.describe('Admin user management', { tag: '@regression' }, () => {
  test(
    'ADM-01 promoting a requester to agent opens the staff pages to them',
    { tag: '@smoke' },
    async ({ admin, newUser }) => {
      const { usersPage } = admin;
      const person = newUser.app;

      await test.step('as a requester the dashboard is closed', async () => {
        await person.page.goto('/dashboard');
        await expect(person.page).toHaveURL(/\/tickets$/);
      });

      await usersPage.search(newUser.email);
      await expect(usersPage.role(newUser.name)).toHaveValue('user');
      await usersPage.role(newUser.name).selectOption('agent');
      // The "Working on" column shows n/a for a requester and a count for
      // staff, so this waits until the new role has been saved.
      await expect(usersPage.row(newUser.email)).not.toContainText('n/a');
      await expect(usersPage.role(newUser.name)).toHaveValue('agent');

      await test.step('as an agent the dashboard opens', async () => {
        await person.page.goto('/dashboard');
        await expect(person.page).toHaveURL(/\/dashboard$/);
        await expect(person.sidebar.userMenu).toContainText('Agent');
        await expect(person.sidebar.link('Ticket queue')).toBeVisible();
      });
    },
  );

  test('ADM-02 demoting an agent returns their active tickets to the queue', async ({
    admin,
    newUser,
    ticket,
  }) => {
    const { usersPage, ticketPage } = admin;

    await test.step('the new user becomes an agent and gets a ticket', async () => {
      await usersPage.search(newUser.email);
      await usersPage.role(newUser.name).selectOption('agent');
      await expect(usersPage.row(newUser.email)).not.toContainText('n/a');

      await ticketPage.goto(ticket.id);
      await ticketPage.assignee.selectOption({ label: newUser.name });
      await expect(ticketPage.activity).toContainText(
        `${adminAccount.name} assigned it to ${newUser.name}`,
      );
    });

    await usersPage.search(newUser.email);
    await usersPage.role(newUser.name).selectOption('user');

    await expect(
      admin.page.getByText('1 active ticket went back to the unassigned queue.'),
    ).toBeVisible();
    await expect(usersPage.role(newUser.name)).toHaveValue('user');

    await test.step('the ticket is unassigned again', async () => {
      await ticketPage.goto(ticket.id);
      await expect(ticketPage.assignee).toHaveValue('');
      await expect(ticketPage.activity).toContainText(
        `${adminAccount.name} unassigned it`,
      );
    });
  });
});
