import { expect, test } from '../fixtures';
import { unique } from '../fixtures/test-data';

test.describe('Knowledge base', { tag: '@regression' }, () => {
  test('KB-01 an agent edits an article and a requester reads the new text', async ({
    agent,
    requester,
  }) => {
    const title = unique('Reset your password');
    const newTitle = `${title} (updated)`;
    const newBody = 'Ask an agent for a reset link. It arrives by email.';

    await test.step('the agent writes an article', async () => {
      await agent.kb.gotoNew();
      await agent.kb.title.fill(title);
      await agent.kb.body.fill('Open the sign-in page and choose Forgot password.');
      await agent.kb.create.click();
      await expect(agent.kb.heading).toHaveText(title);
    });

    await test.step('the agent changes its title and text', async () => {
      await agent.kb.edit.click();
      await expect(agent.kb.heading).toHaveText('Edit article');
      await agent.kb.title.fill(newTitle);
      await agent.kb.body.fill(newBody);
      await agent.kb.save.click();
      await expect(agent.kb.heading).toHaveText(newTitle);
    });

    await test.step('a requester finds and reads the new version', async () => {
      await requester.kb.search(newTitle);
      await requester.kb.card(newTitle).click();
      await expect(requester.kb.heading).toHaveText(newTitle);
      await expect(requester.kb.article).toContainText(newBody);
      await expect(requester.kb.edit).toBeHidden();
    });
  });

  // BUG-002: a rejected article used to lose its title and address, and
  // Published was ticked again.
  test('KB-02 a rejected article keeps what was typed', async ({ agent }) => {
    const { kb } = agent;
    const address = unique('draft').replace(' ', '-');
    const body = 'This text is long enough to be accepted.';

    await kb.gotoNew();
    await kb.title.fill('ab');
    await kb.address.fill(address);
    await kb.body.fill(body);
    await kb.published.uncheck();
    await kb.create.click();

    await expect(kb.title).toHaveAccessibleDescription(
      'Give the article a title (at least 3 characters).',
    );
    await expect(kb.title).toHaveValue('ab');
    await expect(kb.address).toHaveValue(address);
    await expect(kb.body).toHaveValue(body);
    await expect(kb.published).not.toBeChecked();
  });
});
