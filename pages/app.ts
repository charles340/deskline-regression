import type { Page } from '@playwright/test';
import { Sidebar } from './sidebar';
import { SignInPage } from './sign-in.page';
import { SignUpPage } from './sign-up.page';
import { TicketListPage } from './ticket-list.page';

/** The page objects for one browser window, which is one person using Deskline. */
export class App {
  readonly signInPage: SignInPage;
  readonly signUpPage: SignUpPage;
  readonly sidebar: Sidebar;
  readonly ticketList: TicketListPage;

  constructor(readonly page: Page) {
    this.signInPage = new SignInPage(page);
    this.signUpPage = new SignUpPage(page);
    this.sidebar = new Sidebar(page);
    this.ticketList = new TicketListPage(page);
  }
}
