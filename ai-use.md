# AI use declaration

## Coding route and tool

The project uses the vibe coding route. AI-generated code is included in the submission. OpenAI Codex assisted with planning, code generation, refactoring, debugging and verification. GPT-6.2 Astra and GPT-6.2 Sol were used during the final repository review. Earlier Codex model versions were not recorded. The final submission checks also used OpenAI Codex (GPT-6).

## AI-assisted work

- Initial HTML, CSS, JavaScript interactions and bilingual interface copy.
- Client directory structure and the Fetch API integration for listings, applications, diaries and account actions.
- Express routes, SQLite schema, session authentication, input validation, image handling and server-side permissions.
- Deployment adaptation for Netlify Server, PostgreSQL and Blob storage.
- Integration tests, code comments, setup instructions, API documentation and the internal implementation handoff.
- Form feedback and confirmation dialogs in `source/client/js/forms.js` and `i18n.js`, dashboard and upload fixes, malformed JSON handling in `server/app.js` and HTTP regression tests.
- Report drafting, LaTeX diagrams, browser automation and demo editing, including cursor movements, typing and dropdown visuals timed to recorded narration.

## Verification

API integration tests use isolated databases and real HTTP requests. Browser checks cover registering two accounts, publishing a listing, applying, confirming handover and changing diary visibility. Additional checks cover persistence across a restart, access control, simultaneous acceptance and responsive layouts. [Test results](docs/testing.md)
