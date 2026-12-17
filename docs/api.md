# API reference

The Express server serves the web pages and the JSON API. The browser uses a session cookie to authenticate. State-changing requests use `Content-Type: application/json` and `X-Requested-With: MeowHome`. The shared client in `store.js` sets both headers.

Successful reads and updates return HTTP 200. New records return 201. Errors contain an `error` message. Common error codes are 400 for invalid input, 401 for missing or incorrect credentials, 403 for insufficient permission, 404 for missing records, 409 for conflicts, 413 for payloads above the limit, 415 for unsupported request types, and 429 for too many failed sign-in attempts.

## Accounts

- `GET /api/auth/me` returns the current user's ID, name, email and avatar, or `null` for guests.
- `POST /api/auth/register` accepts `name`, `email` and `password`, returns the profile and starts a session. Names are 2–60 characters and passwords are 8–128 characters. Email addresses must be valid and unique regardless of case.
- `POST /api/auth/login` accepts `email` and `password`, returns the profile and sets the session cookie. The server limits failed attempts by IP over a 15-minute window.
- `POST /api/auth/logout` accepts an empty object, removes the current session and returns `{ok: true}`.
- `PATCH /api/profile` accepts `name`, `email` and optional `avatar`. Omit `avatar` to keep the current image, send a data URL to replace it or send `null` to restore the default.
- `PATCH /api/profile/password` accepts `currentPassword` and `newPassword`. The new password must differ from the current one. A successful change keeps the current session active.
- `DELETE /api/profile` accepts `password`. The server checks it and blocks deletion while linked records remain.

## Cats

- `GET /api/cats` returns public listing fields. To request the available adoption feed, pass `page` and optional `limit`, `q`, `breed`, `age`, `gender`, `location` or `sort`. The response contains `items`, `total`, `page`, `pageSize` and `pages`. Page numbers start at 1, and the default size is 6. Age options are `kitten`, `adult` and `senior`. Sort options are `newest`, `youngest`, `oldest` and `name`.
- `GET /api/cats/:id` returns a listing with the rehomer's display name.
- `POST /api/cats` creates an available listing for the signed-in rehomer and returns its ID. The listing input contains `name`, `breed`, `months`, `gender`, `location`, `health`, `personality`, `energy`, `care`, `beginner`, `otherPets`, `description`, `requirements` and `image`. Uploads use an image data URL.
- `PUT /api/cats/:id` accepts the same listing fields. The rehomer can edit an available listing and reuse its current image path.
- `DELETE /api/cats/:id` lets the rehomer delete an available listing without active applications. The database removes linked inactive applications and favourites. The server also removes an uploaded photo once no record refers to it.

The server validates the available breed and location choices, an age of 1–360 months, booleans for suitability, a 30–1500 character description and 15–800 characters of adoption requirements.

## Adoption applications

- `GET /api/applications` returns the user's own applications and those received for their cats. Applicants receive the rehomer's email once the application enters `contacting`, `accepted` or `completed`.
- `POST /api/applications` accepts `catId`, `name`, `email`, `experience`, `home`, `reason` and `consent`. Consent must be `true`. The server rejects attempts to apply for one's own cat or to submit a duplicate active application. `home` and `reason` are optional and limited to 1000 and 1500 characters respectively.
- `PUT /api/applications/:id` lets the applicant edit contact and care details while the application is pending or in discussion and the cat is available.
- `PATCH /api/applications/:id/status` accepts `status`. The applicant can withdraw. The rehomer can start a discussion, accept, reject or confirm handover when the current state allows it.
- `DELETE /api/applications/:id` lets the applicant delete withdrawn, rejected or closed records.

Acceptance reserves the cat. Cancelling an acceptance makes the cat available again. Handover records the adopter and closes other pending applications and discussions for that cat.

## Diaries

- `GET /api/stories` lists public entries and the signed-in user's private entries with author display names.
- `POST /api/stories` accepts `catId`, `title`, `text`, `image` and `public`, returns the entry ID and requires completed adoption.
- `PUT /api/stories/:id` lets the author update the title, text, image and visibility while keeping the linked cat.
- `DELETE /api/stories/:id` lets the author remove an entry. Replaced or deleted uploads are removed once no record refers to them.

Titles are 1–90 characters and entries are 15–5000 characters. The visibility setting also controls access to a photo uploaded for that diary. When an entry reuses the public listing photo, that photo remains visible through the listing.

## Favourites and checklist

- `GET /api/favourites` returns the user's saved cat IDs.
- `PUT /api/favourites/:id` adds a cat to favourites. Repeating the request keeps one record.
- `DELETE /api/favourites/:id` removes a favourite.
- `GET /api/checklist` returns the indices of completed preparation items.
- `PUT /api/checklist/:item` accepts `{checked: true}` or `{checked: false}` for item indices 0–6.

## Data relationships

A user can own many cats, submit many applications and write many diaries. A cat can receive many applications and be linked to many diaries. The `adopterId` field is set on completed handover. Foreign keys and unique indexes enforce these relationships and limit each cat to one accepted or completed application. [PostgreSQL schema](../source/netlify/database/migrations/20261130_initial/migration.sql)
