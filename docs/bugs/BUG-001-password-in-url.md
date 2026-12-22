# BUG-001: Sign-in and sign-up put the password in the URL when the form is submitted before the page's scripts run

|             |                                                       |
| ----------- | ----------------------------------------------------- |
| Found       | 2026-12-22, while writing the sign-in tests           |
| App version | Deskline commit `9038190`                             |
| Browser     | Chromium 159.0.8154.6 (Playwright 1.65.1), Windows 11 |
| Severity    | High, because a password is exposed                   |
| Status      | Fixed in Deskline commit `7d06682`                    |
| Test        | AUTH-05 and AUTH-06 in `tests/auth.spec.ts`           |

## Summary

The forms on `/sign-in` and `/sign-up` depend on a JavaScript submit handler. Until that handler is attached, clicking the button makes the browser submit the form itself, as a GET request to the same page. The email and password then appear in the address bar.

I reproduced it in two situations: with JavaScript turned off, and with JavaScript on but the page's scripts arriving 5 seconds late, which is what a slow connection does.

## Steps to reproduce

1. Start Deskline with the demo data.
2. Turn JavaScript off in the browser. In Chrome: open DevTools, press Ctrl+Shift+P and run "Disable JavaScript".
3. Open `/sign-in`.
4. Enter `luka@example.com` and the password `deskline-demo`.
5. Click **Sign in**.

## Expected result

The password is never part of a URL. Either the person is signed in, or nothing is sent until the form is ready.

## Actual result

The browser goes to:

```
http://localhost:3200/sign-in?email=luka%40example.com&password=deskline-demo
```

The sign-in page loads again with empty fields and no error message. No session cookie is set, and opening `/tickets` leads back to `/sign-in`. The password stays visible in the address bar, and browsers keep visited URLs in their history.

The sign-up form does the same with all three of its fields:

```
http://localhost:3200/sign-up?name=Probe+Person&email=probe%40example.com&password=typed-password-123
```

With scripts loading at normal speed the form works: a wrong password shows "Invalid email or password" and the URL stays `/sign-in`.

## Cause

`AuthForm` in `src/components/auth-form.tsx` renders `<form onSubmit={onSubmit}>` with no `method` attribute. In the browser the form element reports method `get` and no action, so a submit that React does not intercept is a GET to the current address.

## Fix

Deskline commit `7d06682` changes `AuthForm` in two ways:

- The submit button is disabled until React has hydrated the form. A disabled button also stops the Enter key from submitting, so the browser sends nothing before the handler exists.
- The form has `method="post"`, so its fields could not reach the URL even if the browser did submit it.

With JavaScript off, the form now shows "This form needs JavaScript. Turn it on and reload the page."

## Regression tests

AUTH-05 (sign-in) and AUTH-06 (sign-up) hold back the page's scripts, fill in the form, then press Enter and click the button. They check that the URL has not changed, let the scripts load, and check that the form then works.

Both tests failed against commit `9038190` with the password in the URL they received, and both pass against `7d06682`.
