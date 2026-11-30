# MeowHome

MeowHome connects cat owners and prospective adopters. One account can publish a cat, apply to adopt, track applications and keep an adoption diary. The interface supports English and Traditional Chinese.

## Use the application

1. Register and sign in. Use separate browser sessions to try both sides of an adoption.
2. As the rehomer, choose **Rehome a cat**, enter the cat's details and upload a JPG, PNG or WebP photo.
3. As an adopter, open **Find a cat**, choose the listing and submit an application.
4. As the rehomer, open **My listings** to review and accept the application. Acceptance reserves the cat and removes it from the adoption feed.
5. After the handover, confirm it in **My listings**. The selected application is marked complete and other open applications close. The adopter can now write a public or private diary.

Users can also edit their profile and avatar, change their password, save favourites, take the matching quiz and track their preparation checklist.

## Netlify deployment

This branch uses Netlify Server to run Express. Frontend files are served from `source/client/`. Postgres stores account records, application data and image references. Netlify Blobs stores uploads. The production database and Blob store are shared by all sessions on the published site.

Install Node.js 24 or later and Netlify CLI 27.17 or later. From the repository root, run:

```sh
cd source
npm ci
netlify link
netlify deploy --prod --context production --dir client
```

The deploy command applies SQL migrations from `source/netlify/database/migrations/`. The sample catalogue includes seven available cats and one public adoption diary. The photos are bundled in the client. Netlify provides the database connection and Blob store credentials at runtime.

For the SQLite version and local setup instructions, use the [main branch](https://github.com/onoizu/MeowHome/tree/main).

## Tests

Run `npm test` from `source/`. The HTTP integration tests exercise registration, profile changes, publishing, concurrent application acceptance, handover, diary permissions and persistence across an Express restart.

[API reference](docs/api.md) · [Test cases](docs/testing.md) · [Photo and asset credits](ASSETS.md)
