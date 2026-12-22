# BUG-002: Forms come back empty when the server rejects them

|             |                                                                   |
| ----------- | ----------------------------------------------------------------- |
| Found       | 2026-12-22, while writing the requester ticket tests              |
| App version | Deskline commit `1435763`                                         |
| Browser     | Chromium 159.0.8154.6 (Playwright 1.65.1), Windows 11             |
| Severity    | Medium. Nothing is saved wrongly, but the text has to be retyped  |
| Status      | Fixed in Deskline commits `ec2ddd5` and `ac9a8bd`                 |
| Test        | REQ-02, REQ-04 and KB-02                                          |

## Summary

When the server rejects the new ticket form, the reply form or the article form, the page shows the error message next to an empty form. Everything the person typed is gone, including a long description or reply.

## Steps to reproduce

1. Start Deskline with the demo data and sign in as `luka@example.com`.
2. Open `/tickets/new`.
3. Enter the title `Z123`, which is one character too short.
4. Choose the category **Hardware** and the priority **Urgent**.
5. Type a few sentences under **What happened?**
6. Click **Submit ticket**.

## Expected result

The message "Give the ticket a short title (at least 5 characters)." appears under the title, and the form still holds the title, the description, the category and the priority, so the person only has to correct the title.

## Actual result

The message appears, but the title and the description are empty, the category is back to Other and the priority is back to Normal.

Two other forms do the same:

| Form                      | How to get it rejected                         | What is lost                                          |
| ------------------------- | ---------------------------------------------- | ----------------------------------------------------- |
| Reply on a ticket         | Send a reply of 5001 characters                | The whole reply                                       |
| Article, as an agent      | Title `ab`, or an address that is taken (`vpn`) | Title and address, and **Published** is ticked again  |

The article text itself stays in place.

## Cause

The three forms pass a server action to `<form action>` and read the result with `useActionState`. React 19 resets a form's uncontrolled fields when its action finishes, whether the action accepted the data or not. The fields had no default values, so the reset emptied them. The article text survived because that one field is controlled by React state.

## Fix

Deskline commits `ec2ddd5` (ticket and reply forms) and `ac9a8bd` (article form):

- An action that rejects a form now returns the submitted values together with the error.
- Each field uses the returned value as its default, so React's reset puts the text back.
- The category and priority selects are remounted with a `key`, because React ignores a new `defaultValue` on a select that is already on the page.

## Regression tests

REQ-02 submits a ticket with a short title and checks all four fields afterwards. REQ-04 sends a reply that is too long, checks that it is still in the box, then sends a shorter one and checks that the box empties.

Both tests failed against commit `1435763`, where the fields came back as empty strings, and both pass against `ac9a8bd`.

KB-02 submits an article with a title that is too short and checks the title, the address, the text and the **Published** box. It was written after the fix and passes against `ac9a8bd`. On `1435763` I saw the article form fail by hand, with a script that followed the same steps.
