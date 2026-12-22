# Deskline regression tests

[![Regression](https://github.com/charles340/deskline-regression/actions/workflows/regression.yml/badge.svg)](https://github.com/charles340/deskline-regression/actions/workflows/regression.yml)

End-to-end regression tests for [Deskline](https://github.com/charles340/helpdesk-app), a help desk web app. They are written in TypeScript with Playwright and run in Chromium.

The report of the latest run on `main` is public: https://charles340.github.io/deskline-regression/

## What it tests

24 tests use the app through the browser as a requester, an agent and an admin.

| ID      | What the test checks                                                  | Smoke |
| ------- | --------------------------------------------------------------------- | ----- |
| AUTH-01 | A valid password opens My tickets                                     | yes   |
| AUTH-02 | A wrong password shows an error and stays on the sign-in page         |       |
| AUTH-03 | Sign out ends the session, and a copy of the old cookie stops working |       |
| AUTH-04 | A signed-out visitor is sent to the sign-in page                      |       |
| AUTH-05 | The sign-in form never puts the password in the URL                   |       |
| AUTH-06 | The sign-up form never puts the password in the URL                   |       |
| REQ-01  | A new ticket opens with status New and is listed in My tickets        | yes   |
| REQ-02  | A title under 5 characters is rejected and the form keeps its text    |       |
| REQ-03  | A reply is added to the conversation                                  |       |
| REQ-04  | A reply over 5000 characters is rejected and kept in the box          |       |
| REQ-05  | Closing a ticket removes the reply box                                |       |
| REQ-06  | A resolved ticket can be reopened                                     |       |
| AGT-01  | Changing the status updates the badge and the activity log            | yes   |
| AGT-02  | Changing the priority moves the deadline                              |       |
| AGT-03  | A ticket can be assigned, passed on and unassigned                    |       |
| AGT-04  | An internal note is marked and shown to other staff                   |       |
| PERM-01 | A requester does not see internal notes, on the page or in its HTML   | yes   |
| PERM-02 | A requester cannot open or list another person's ticket               |       |
| PERM-03 | A requester is kept out of the staff pages                            |       |
| PERM-04 | An agent is kept out of the Users page                                |       |
| ADM-01  | Promoting a requester to agent opens the staff pages to them          | yes   |
| ADM-02  | Demoting an agent returns their active tickets to the queue           |       |
| KB-01   | An agent edits an article and a requester reads the new text          |       |
| KB-02   | A rejected article keeps what was typed                               |       |

## Bugs found

Writing the tests turned up two bugs in Deskline. Each one has a report here, a fix in Deskline and tests that failed before the fix.

| Report                                                     | Problem                                                                                        | Tests                 |
| ---------------------------------------------------------- | ---------------------------------------------------------------------------------------------- | --------------------- |
| [BUG-001](docs/bugs/BUG-001-password-in-url.md)            | Sign-in and sign-up put the password in the URL when submitted before the page's scripts ran   | AUTH-05, AUTH-06      |
| [BUG-002](docs/bugs/BUG-002-rejected-forms-lose-input.md)  | Forms came back empty when the server rejected them                                            | REQ-02, REQ-04, KB-02 |

## How to run it

You need Node 22 or newer, [Bun](https://bun.sh) to build Deskline, and a copy of both repositories next to each other.

```
git clone https://github.com/charles340/helpdesk-app
git clone https://github.com/charles340/deskline-regression
cd helpdesk-app
bun install
cd ../deskline-regression
npm ci
npx playwright install chromium
```

Set `DESKLINE_DIR` to the Deskline folder and run the tests. In PowerShell:

```
$env:DESKLINE_DIR = '..\helpdesk-app'
npm test
```

With `DESKLINE_DIR` set, Playwright loads Deskline's demo data into a database of its own, builds the app and starts it on port 3200. If something already answers on that port, the tests use it as it is. To test a Deskline that runs somewhere else, set `BASE_URL` to its address.

| Command                   | What it runs                             |
| ------------------------- | ---------------------------------------- |
| `npm test`                | Every test                               |
| `npm run test:smoke`      | The 5 smoke tests                        |
| `npm run test:regression` | Every test tagged `@regression`, all 24  |
| `npm run report`          | Opens the HTML report of the last run    |

A failed test leaves a screenshot and a Playwright trace in `test-results/`.

## How it is built

- `pages/` holds one page object per page. `App` groups them for one browser window, which stands for one person.
- `fixtures/` gives a test the people it asks for. `requester`, `agent` and `admin` are windows that are already signed in, using cookies that `tests/auth.setup.ts` saves once per run. `ticket` and `newUser` create a ticket or an account for one test.
- Every test creates the data it needs, so the tests run in parallel and in any order. Running each test 5 times in one go gave 123 passes out of 123.
- Locators use roles and labels. The two exceptions are in `pages/ticket.page.ts`, each with a comment that says why.
- There are no fixed waits and no retries. A test that only passes on a second try fails the run.

## How the pipeline works

[`regression.yml`](.github/workflows/regression.yml) runs in GitHub Actions on every push and pull request to `main`. It can also be started by hand, with a choice between the smoke tests and the whole suite.

1. It checks out this repository and Deskline. Deskline is pinned to one commit, so a change in the app cannot turn the pipeline red unnoticed.
2. It creates a random auth secret for the run and hides it in the log. No secret, `.env` file or saved sign-in state is stored in this repository.
3. It installs, seeds and builds Deskline, starts it and asks for the sign-in page until it answers.
4. It installs Chromium, checks the types and runs the tests.
5. It writes a table of results to the run's summary page and keeps the HTML report as an artifact for 14 days.
6. After a run of the whole suite on `main`, a second job publishes the report to GitHub Pages. The job is set to run after failed tests too, so the public report shows the latest result. A smoke run started by hand leaves the public report alone.

## Known limits

- The tests run in Chromium only, at one desktop window size.
- Deskline limits sign-in to 3 attempts per 10 seconds. The tests turn that limit off with the app's own `AUTH_RATE_LIMIT` setting, so the limit itself is not tested.
- The app runs on PGlite, the built-in database Deskline uses when no Postgres server is configured. The tests have not run against a Postgres server.
- The app is started with `next start`, the same way Deskline's own end-to-end tests start it. Deskline's Docker image is not tested.
- The tests depend on Deskline's demo accounts and on the demo article with the address `vpn`.
- Tests leave their tickets, accounts and articles behind. The pipeline starts from a new database on every run.
- Moving the pinned Deskline commit forward is done by hand.
