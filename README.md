# MeowHome


MeowHome connects people looking to adopt a cat with owners looking to rehome one. Anyone can browse available cats. With one account, a user can publish a listing, apply to adopt another user's cat, and follow both activities from a personal dashboard. The interface supports English and Traditional Chinese.

## Run locally

Install **Node.js 22.13 or later** and npm. From the project root, run these commands:

```sh
cd source
npm ci
npm run db:seed
npm start
```

Open [MeowHome on localhost](http://127.0.0.1:3000/). The seed command creates the schema and adds two test accounts, seven available cats and a completed adoption with one public diary to an empty database. It preserves existing data when accounts are already present. To initialise a fresh database with no sample records, run `npm run db:init` in place of `npm run db:seed`.

### Environment variables


The defaults work for local use. To override them, copy [`source/.env.example`](source/.env.example) to `source/.env` and edit the values. Relative paths are resolved from `source/`.

- `HOST` and `PORT` default to `127.0.0.1` and `3000`.
- `DATABASE_FILE` defaults to `database/meowhome.sqlite`. SQLite stores accounts, listings, applications, diaries and image references.
- `UPLOAD_DIRECTORY` defaults to `database/uploads` and stores uploaded photographs and avatars.
- `PUBLIC_ORIGIN` is optional. Set it to the site's HTTPS origin when serving the local build through a reverse proxy.

**Local data:** When run locally, MeowHome stores accounts and application data in `source/database/meowhome.sqlite` by default. This file is machine-local and is not included in Git, so a fresh setup on another computer starts with a separate database. Register a new account, or copy and configure the existing database file if you need to transfer local data. The hosted deployment uses a separate database.


### Try the adoption workflow

Use a regular browser window and a private window to keep the two sessions separate. Both seeded accounts use the password `MeowHome2026!`.

- **Sam (adopter)** uses `adopter@example.test`.
- **AN MEIHUI (rehomer)** uses `rehomer@example.test`.

1. Sign in as Sam, open **Find a cat**, select **Mochi** and submit an adoption application. Sam can edit or withdraw it under **My applications**.
2. Sign in as AN MEIHUI, open **My listings** and accept Sam's application for Mochi. This reserves Mochi and removes her from the available listings.
3. As AN MEIHUI, select **Confirm handover**. Mochi becomes adopted, Sam's application is completed, and any other open applications for Mochi close in the same transaction.
4. As Sam, open **My diaries** and write an entry for Mochi. Private entries stay in Sam's dashboard. Public entries appear under **Adoption diaries**.
5. To try publishing a listing, choose **Rehome a cat**, enter the cat's details and upload a JPG, PNG or WebP photo. You can use a photo from [the sample assets](source/client/assets/sample-cats/).

## Implementation

The browser uses HTML, CSS and JavaScript and sends JSON requests to the Node.js and Express API. The API validates input, checks session and ownership permissions, and reads or writes records in the database.

- [`source/client/`](source/client/) contains the pages, styles, scripts and assets for discovery, adoption, rehoming, the dashboard, matching and care guides.
- [`source/server/`](source/server/) contains authentication, image handling and the routes for accounts, listings, applications and diaries.
- [`source/database/`](source/database/) contains the SQLite schema and seed data.
- [`source/tests/`](source/tests/) contains the integration tests.

## Deployment


Visitors can browse available cats and read public adoption diaries on the hosted site. To publish a listing or apply for a cat online, register an account on the site. The two test accounts above are for the local SQLite setup. [Open MeowHome](https://meowhome-comp3421.netlify.app/)

The hosted version runs Express on Netlify Server. Both branches use the same browser files and API routes. PostgreSQL stores accounts, listings, applications and diaries, and Netlify Blobs stores uploaded photos. For a two-person test online, register two separate accounts and publish a new cat from one of them. The sample owners on the hosted site do not share the local test passwords. [Deployment source](https://github.com/onoizu/MeowHome/tree/netlify-deploy)

## Operational limits

Select **EN** or **繁體** to change the interface and form messages. The operating system controls its file picker. User-written text stays in its original language.

The open adoption feed checks for changes every 10 seconds while visible and when you return to its tab. Other open views can be refreshed to see changes from another session. Users arrange the handover directly using the contact information in the application. Live availability follows the Netlify Free plan's usage limits.

## Tests and references

Run `npm test` from `source/`. The tests use a temporary database and cover registration, uploads, application permissions, simultaneous acceptance attempts, handover, diary visibility and data persistence after a server restart.

[API reference](docs/api.md) · [Test cases](docs/testing.md) · [Photo and asset credits](ASSETS.md)
