# Crazed Beauty: Product Selection Guide Library Expansion

Date: 28 December 2026

## What was added

The product library now includes 2,000 use-case selection guides across 100 beauty product families, plus 100 family overview pages and one searchable main directory.

| Product area | Families | Use-case guides |
|---|---:|---:|
| Skin care | 25 | 500 |
| Hair care | 25 | 500 |
| Makeup | 20 | 400 |
| Body care | 15 | 300 |
| Nails | 10 | 200 |
| Fragrance | 5 | 100 |
| **Total** | **100** | **2,000** |

## How the new pages work

Each guide pairs a product family with a specific consumer use case. Examples include choosing hairspray for fine hair, sunscreen for daily use, shampoo for colour-treated hair, foundation for deeper skin tones, deodorant for sensitive-feeling underarms, gel polish for safe home or salon use, and fragrance for shared workspaces.

Each use-case page includes:

- A description of the product category and its formats.
- Context-specific considerations for the stated use case.
- Product-family-specific comparison points.
- Instructions, routine and storage considerations.
- Ingredient and marketing-claim checks.
- Safety notes and situations where professional advice may be appropriate.
- A quick buying checklist and links to related directories.

## Distinction from named product reviews

These 2,000 new pages are category/use-case editorial guides. They are not 2,000 invented brand SKUs, product reviews, ingredient lists, prices or stock records. The existing named product pages (including the Elnett product family and variants) and existing brand profiles remain intact and are linked from the new library where relevant.

A bulk Open Beauty Facts product export was not imported into this update. The new directory links readers to Open Beauty Facts as a community product-label reference, but the guide content does not claim to have verified or imported its records. Community product entries may be incomplete or out of date; the current package label and manufacturer's live information remain the reference for an individual product.

## Navigation and indexing

- Added `/product-guides/` to the Explore menu on all 3,115 HTML pages.
- Added links to the new directory from the homepage and `/products/`.
- Added 100 family hubs and 2,000 leaf guide pages under `/product-guides/`.
- Rebuilt `search-index.json`, `sitemap.xml`, `/sitemap/` and `/everything/` using `scripts/build-static-indexes.js`.
- Added `PRODUCT-GUIDE-LIBRARY-MANIFEST.json` with the generated routes and counts.
- Added `scripts/expand-product-guides.py` so the family/use-case library can be regenerated.

## Design

The generated pages use the site's shared stylesheets, Times New Roman typography, black text and borders on a white background, the shared navigation, breadcrumbs and footer.
