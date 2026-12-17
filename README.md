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

[Open the deployed site](https://meowhome-comp3421.netlify.app/). The connected production branch is `netlify-deploy`. Its `netlify.toml` uses `source/` as the base directory and `client/` as the publish directory. Netlify provides database and storage credentials at runtime. Migrations in `source/netlify/database/migrations/` create the schema and add the sample catalogue. Existing accounts and uploaded photos are stored separately from the deployed files.

Register two accounts in separate browser sessions to test both roles. The local SQLite test passwords do not apply to the hosted sample owners. The public catalogue checks for updates every 10 seconds while visible. Refresh the dashboard after an action in the other window. Availability is subject to Netlify usage limits.

For the SQLite version and local setup instructions, use the [main branch](https://github.com/onoizu/MeowHome/tree/main).

## Tests

Use Node.js 24 or later. Run `npm ci` and `npm test` from `source/`. The HTTP integration tests exercise registration, profile changes, publishing, concurrent application acceptance, handover, diary permissions and persistence across an Express restart.

[API reference](docs/api.md) · [Test cases](docs/testing.md) · [Photo and asset credits](ASSETS.md)
