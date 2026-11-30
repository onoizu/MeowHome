# MeowHome test results

On the Netlify branch, the 11 API tests exercise temporary PostgreSQL and an in-memory image store. The SQLite and Chrome results below document the local version in the main branch.

The API suite runs over HTTP with an isolated SQLite database and a temporary upload directory. Run `npm test` from `source/`. The Node test runner counts ten subtests and their enclosing test.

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
