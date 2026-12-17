# MeowHome test results

## Release checks, 18 December 2026

Run `npm test` in `source/` on the branch being checked. The SQLite branch uses a temporary database file and upload directory. The Netlify branch uses an isolated PostgreSQL instance and an in-memory image store. Neither suite calls the public site.

| Check | Expected and observed result |
| --- | --- |
| SQLite API | 11 scenarios plus the enclosing suite passed (12/12). |
| PostgreSQL API | The same scenarios and a migration test passed (13/13 including the enclosing suite). |
| Invalid JSON | A malformed registration request returned 400 and a fixed error message without echoing the input. |
| English forms | In Chrome with a Chinese locale, blank fields, a malformed email, short text, an invalid age, an unanswered quiz and unchecked consent all showed English feedback in EN mode. Switching languages updated the feedback. |
| Mobile and desktop | All nine pages switched back to English at 360 and 1280 pixels without horizontal page overflow or script errors. |
| Two browser sessions | The owner uploaded a photo, published and edited Milo's listing. The adopter saved Milo, found him in the quiz, applied and edited the application. The owner opened a discussion and accepted. Milo disappeared from search. |
| Handover and diary | After handover, the adopter uploaded a private photo and reloaded the diary. The other session saw the entry only after publication. The author deleted it. Both the local and deployment branches passed this flow in isolation. |

## Earlier checks

The following cases were verified on 28 November 2026 using Node.js 25.5.0, SQLite and Chrome.

| Test | Expected behaviour | Result |
| --- | --- | --- |
| Install from a clean copy and run `npm run db:seed` twice | Two working test accounts, seven available cats and one public diary. The second run preserves data. | Pass |
| Browse the seeded feed | Two pages with readable images. | Pass |
| Register two users in separate browser sessions, then publish and edit a photo listing | The adopter sees the changes and can save the listing. | Pass |
| Submit and edit an application with optional fields omitted, excessive text or missing consent | Valid requests can be edited. Invalid requests show an error. | Pass |
| Submit two concurrent acceptances for the same cat, then cancel the accepted application | Exactly one acceptance succeeds. Cancelling opens the listing again. | Pass |
| Confirm handover, reload the page and restart the server | The cat remains adopted and competing applications remain closed. | Pass |
| Upload a photo to a private diary, make it public and make it private again | Access to the entry and its independent upload follows the visibility setting. | Pass |
| Change an avatar, change the nickname and restore the default avatar | The nickname edit retains the avatar. Restoring the default removes an unused upload. | Pass |
| Complete publishing, application, handover and diary editing in Traditional Chinese | The flow works in Traditional Chinese and all nine pages fit a 360 px viewport. | Pass |
| Sign in through a simulated HTTPS reverse proxy | The session cookie includes the Secure attribute. | Pass |

On 30 November 2026, the submission check repeated the clean installation, two seed runs and all 11 API tests. Chrome decoded the seven listing photos and loaded the public diary photo from local assets. Sign-in as AN MEIHUI succeeded. All nine pages opened at 1280 px and 360 px with no page script errors or horizontal overflow. The existing local database also passed the photo and diary checks.
