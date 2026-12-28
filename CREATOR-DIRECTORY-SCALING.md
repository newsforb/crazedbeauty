# Crazed Beauty people directory — scale and bulk import

Updated 28 December 2026.

## Current directory

The source-of-truth file `creators/creators.json` now contains **397 public profiles** covering people and practitioners involved in the beauty industry. The directory generates one static, indexable profile page per record at `/creators/profiles/<slug>/`.

Current coverage spans makeup artists and educators; beauty reviewers and creators; dermatologists, skin therapists and skincare educators; cosmetic scientists; hair stylists, colourists, trichologists and barbers; nail artists and technicians; beauty journalists and editors; photographers and creative production; brand founders; and beauty public-relations, marketing and e-commerce professionals.

The directory page supports:

- Search by creator name, focus area, category or platform.
- Filter by category and Instagram, TikTok or YouTube.
- 24 results per page, with Previous / Next controls.
- A single JSON dataset rather than thousands of embedded cards.
- One generated HTML profile page per record, indexed in `search-index.json` and listed in `sitemap.xml`.

**Scope note:** “All people involved in beauty” is not a finite or publicly enumerable set. This is a curated, source-led discovery directory, not a complete census of the global industry. Public accounts can change, become private or be renamed; inclusion is not endorsement, credential verification or a claim of partnership. Users should verify current credentials with the relevant professional regulator where that matters.

## Add a dataset

1. Copy `creators/import-template.csv` and add records. Required columns: `name`, `focus`, `profileUrl`. Optional columns: `category`, `summary`, `sourceUrl`, `sourceLabel`.
2. Use a public HTTPS profile URL from Instagram, TikTok or YouTube. Add a reliable editorial, official or industry source to `sourceUrl` and `sourceLabel` where available.
3. Import and build:

   ```bash
   node scripts/import-creator-profiles.js path/to/your-profiles.csv
   node scripts/build-creator-profiles.js
   node scripts/build-static-indexes.js
   ```

4. The importer skips duplicate profile URLs / handles and aborts without writing if a row is invalid. It does not import email addresses, phone numbers, follower counts or private contact details.
5. Run internal-link, HTML, sitemap and JavaScript checks before deployment.

The CSV importer can merge thousands of rows in one batch. The build step creates one static page per unique profile. A separate 2,767-record stress test (2,828 total with the then-current records) previously generated all profile pages, search entries and sitemap URLs. Those artificial test rows were not kept in the live dataset.

## Discovery sources and methodology

The latest expansion combines public editorial and professional directories. These are discovery sources, not necessarily licences to republish an entire database. Each individual record links to the source used for its role/profile context where supplied.

- [Feedspot — beauty influencers](https://influencers.feedspot.com/beauty_instagram_influencers/)
- [Feedspot — makeup influencers](https://influencers.feedspot.com/makeup_instagram_influencers/)
- [Feedspot — skincare influencers](https://influencers.feedspot.com/skincare_instagram_influencers/)
- [Feedspot — esthetician influencers](https://influencers.feedspot.com/esthetician_instagram_influencers/)
- [Feedspot — hair influencers](https://influencers.feedspot.com/hair_care_instagram_influencers/)
- [Representative Media — talent directory](https://inclusivemedia.info/talent-directory/), a contributor-submitted directory that expressly says profiles are not vetted or endorsed by the directory operator.
- [Bustle — 2026 Beauty Icon Awards: hair professionals](https://www.bustle.com/beauty/hair-whisperers-bustle-beauty-icon-awards-2026)
- [Bustle — 2026 Beauty Icon Awards: nail professionals](https://www.bustle.com/beauty/nail-architects-beauty-icon-awards-2026)
- [Redken — artistic ambassador network](https://www.redken.com/meet-the-redken-brand-ambassadors.html)
- [SheerLuxe — manicurist directory](https://sheerluxe.com/beauty/hair-nails/the-sl-directory-our-little-black-book-of-manicurists)
- [Influencers.club — nail artists](https://influencers.club/top-influencers/nail-artists/)

A public social handle is not, by itself, proof of professional status, qualifications, current activity or consent to be endorsed. Profile pages therefore describe the directory focus as a topic grouping, direct readers to the public profile for current self-description, and explicitly avoid claiming credentials that the source does not establish. Legacy records without a separate editorial context source point to the public social profile itself.

A potential paid source for a licensed UK dataset is [Influencer Connect's beauty influencer database](https://influencerconnect.co.uk/beauty-influencers). It has not been purchased, downloaded or included in this project. Review licensing, privacy terms, attribution and removal obligations before acquiring or importing any third-party dataset.

## File map

- `creators/creators.json` — source-of-truth directory records.
- `creators/import-template.csv` — CSV header and example row.
- `scripts/import-creator-profiles.js` — CSV importer and duplicate / URL validation.
- `scripts/build-creator-profiles.js` — searchable directory and profile page generator.
- `creator-directory.js` — search, filters and 24-result pagination.
- `site-enhancements.css` — shared black-on-white design system.

## Validation

After importing, the number of generated creator bio pages must match the number of unique entries in `creators/creators.json`. The XML sitemap and search index must include the same profile URLs.
