# Design update

This update applies a consistent black-and-white visual system to the Crazed Beauty static site.

## Shared design

- Times New Roman typography throughout.
- Black text and borders on white backgrounds; no grey UI surfaces.
- Minimal square-cornered cards, controls, tables, and content panels.
- Shared responsive spacing, heading hierarchy, and link treatment.

## Navigation and accessibility

- Replaced the very long exposed link row with six primary destinations and an Explore disclosure containing the remaining original links.
- Preserved the language switcher and site search on every page.
- Added a skip-to-content link and a main-content anchor on every page.
- Added current-section indication for primary and Explore links.

## Homepage

- Reworked the opening section into a clearer introduction with direct links to provider search, the 57-treatment directory, prices, and latest articles.
- Kept the existing directory data, treatment filters, maps/search behaviour, article links, categories, and supporting information.

## Files updated

- `site-enhancements.css` — shared visual system for all pages.
- `site-search.js` — current-section navigation state; existing menu and search behaviour retained.
- All 607 original HTML pages — compact shared navigation and accessibility anchor. The creator expansion subsequently brought the site to 615 HTML pages; see `CREATOR-PROFILES-EXPANSION.md`.
- `index.html` — revised homepage introduction and page shortcuts.
