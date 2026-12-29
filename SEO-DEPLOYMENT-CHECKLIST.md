# Crazed Beauty SEO deployment checklist

The source-level changes in this archive are complete. The following checks require access to the production domain or accounts and cannot be completed from a ZIP file alone.

## Google Search Console

- Verify the `crazedbeauty.com` Domain property (or the appropriate URL-prefix property) in Google Search Console.
- Submit `https://crazedbeauty.com/sitemap.xml` and confirm that Google can fetch and process it.
- Review the Pages/indexing report for `Crawled - currently not indexed`, `Discovered - currently not indexed`, duplicate canonical, redirect and blocked-resource patterns. Inspect examples from the main page types and locales rather than treating the count alone as a diagnosis.
- Use URL Inspection on representative homepage, treatment, concern-guide, local-hub and translated URLs after deployment.
- Recheck the report after a crawl cycle; do not assume every valid URL will be indexed.

## Core Web Vitals and real-device performance

- Run PageSpeed Insights and Lighthouse against representative high-traffic pages and mobile layouts after deployment.
- Check field data separately from lab data. The current good Core Web Vitals thresholds are LCP at or below 2.5 seconds, INP below 200 milliseconds and CLS below 0.1 (75th-percentile assessment).
- Investigate any remaining render-blocking CSS/JavaScript, oversized third-party embeds, layout shifts and slow server responses. The WebP changes in this archive are not a substitute for live measurement.

## Analytics and measurement

- Connect the site's approved analytics property and consent setup; do not paste an unverified measurement ID into the source.
- Track organic landing-page clicks, impressions, CTR and average position in Search Console. Review query/page pairs with high impressions and low CTR before changing titles.
- Keep a baseline by language and page type. Avoid treating short-term fluctuations as evidence that an SEO change worked or failed.
- Review the Search Console performance data and any available AI-feature visibility reporting periodically; do not rely on unverified third-party AI-citation scores.

## Provider and local SEO data

- Before publishing provider detail pages or provider-specific `BeautySalon` / `HealthAndBeautyBusiness` structured data, verify each business's identity, address, coordinates, phone, hours, services, prices and canonical business URL with the provider or another reliable first-party source.
- Keep OpenStreetMap-derived discovery separate from confirmation that a business offers a particular treatment. Refresh stale records and clearly label directory-sourced facts.
- Create additional city or neighborhood landing pages only where Crazed Beauty genuinely covers that area and can provide useful, non-duplicative local information.
- Claim or manage Google Business Profiles only with the business owner's authorization. A directory publisher should not create or edit a profile on a provider's behalf without permission.

## Editorial trust and medical/beauty content

- Assign named authors and reviewers only when their identities, roles and current qualifications can be substantiated. Obtain approval for bios and credentials before publishing them.
- Publish a real corrections contact route (for example, a monitored editorial email or contact page) and test that it is monitored. No contact address was present in the supplied archive, so none has been invented.
- Cite primary or authoritative sources for clinical claims, contraindications, risks and aftercare; review those sources whenever treatment guidance is updated.
- Date-stamp prices and explain whether they are provider quotes, menu snapshots or estimates. Do not describe a small sample as a market average.
- Label affiliate, sponsored and gifted relationships clearly and near the relevant recommendation.

## Authority and ongoing maintenance

- Build links through useful editorial assets, expert contributions and legitimate local partnerships; do not purchase links or manufacture endorsements.
- Review suspicious backlinks before taking action. Do not submit a disavow file simply because a third-party tool labels links “toxic”.
- Review index coverage, CWV, broken links, outdated prices and content accuracy at least quarterly.
- Run `node scripts/build-static-indexes.js` and `node scripts/seo-audit.js` after adding, removing or translating pages.
