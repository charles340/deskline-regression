import type { Page } from '@playwright/test';
import { NewTicketPage } from './new-ticket.page';
import { Sidebar } from './sidebar';
import { SignInPage } from './sign-in.page';
import { SignUpPage } from './sign-up.page';
import { TicketListPage } from './ticket-list.page';
import { TicketPage } from './ticket.page';

/** The page objects for one browser window, which is one person using Deskline. */
export class App {
  readonly signInPage: SignInPage;
  readonly signUpPage: SignUpPage;
  readonly sidebar: Sidebar;
  readonly ticketList: TicketListPage;
  readonly newTicketPage: NewTicketPage;
  readonly ticketPage: TicketPage;

  constructor(readonly page: Page) {
    this.signInPage = new SignInPage(page);
    this.signUpPage = new SignUpPage(page);
    this.sidebar = new Sidebar(page);
    this.ticketList = new TicketListPage(page);
    this.newTicketPage = new NewTicketPage(page);
    this.ticketPage = new TicketPage(page);
  }
}
