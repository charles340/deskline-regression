import type { Locator, Page } from '@playwright/test';

/** The article list, one article's page, and the form that edits an article. */
export class KnowledgeBasePage {
  readonly heading: Locator;
  readonly searchBox: Locator;
  readonly searchButton: Locator;
  /** On the list, for agents and admins. */
  readonly newArticle: Locator;
  /** On an article's page, for agents and admins. */
  readonly edit: Locator;
  /** The article being read: its title, date and text. */
  readonly article: Locator;

  // The form on /kb/new and /kb/<address>/edit.
  readonly title: Locator;
  readonly address: Locator;
  readonly body: Locator;
  readonly published: Locator;
  readonly create: Locator;
  readonly save: Locator;

  constructor(private readonly page: Page) {
    this.heading = page.getByRole('heading', { level: 1 });
    this.searchBox = page.getByRole('searchbox', { name: 'Search articles' });
    this.searchButton = page.getByRole('button', { name: 'Search' });
    this.newArticle = page.getByRole('link', { name: 'New article' });
    this.edit = page.getByRole('link', { name: 'Edit' });
    this.article = page.getByRole('article');

    this.title = page.getByLabel('Title');
    this.address = page.getByLabel('Address');
    this.body = page.getByRole('textbox', { name: 'Article' });
    this.published = page.getByLabel('Published');
    this.create = page.getByRole('button', { name: 'Create article' });
    this.save = page.getByRole('button', { name: 'Save changes' });
  }

  async goto() {
    await this.page.goto('/kb');
  }

  async gotoNew() {
    await this.page.goto('/kb/new');
  }

  async search(text: string) {
    await this.goto();
    await this.searchBox.fill(text);
    await this.searchButton.click();
  }

  /** An article's card in the list. */
  card(title: string): Locator {
    return this.page.getByRole('link', { name: title });
  }
}
