const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const siteUrl = 'https://crazedbeauty.com';
const modifiedDate = new Date().toISOString().slice(0, 10);

const categoryGuides = {
  'facials-skin': [
    ['Uneven tone and texture', '/guides/uneven-tone-or-texture/'],
    ['Melasma and hyperpigmentation', '/guides/melasma-and-hyperpigmentation/'],
    ['Dry or dull skin', '/guides/dry-or-dull-skin/'],
  ],
  'brows-lashes': [
    ['Lash care between appointments', '/guides/lash-care-between-appointments/'],
    ['Makeup hygiene and eye safety', '/guides/makeup-hygiene-and-eye-safety/'],
    ['Patch testing beauty products', '/guides/patch-testing-beauty-products/'],
  ],
  'cosmetic-clinical': [
    ['Choosing a cosmetic procedure safely', '/guides/choosing-a-cosmetic-procedure-safely/'],
    ['Preparing for a beauty treatment', '/guides/preparing-for-a-beauty-treatment/'],
    ['Melasma and hyperpigmentation', '/guides/melasma-and-hyperpigmentation/'],
  ],
  hair: [
    ['Frizzy or damaged hair', '/guides/frizzy-or-damaged-hair/'],
    ['Afro-textured hair and scalp care', '/guides/afro-textured-hair-and-scalp-care/'],
    ['A practical wash-day routine', '/guides/wash-day-hair-routine/'],
  ],
  'hair-removal': [
    ['Unwanted hair: options to compare', '/guides/unwanted-hair/'],
    ['Patch testing beauty products', '/guides/patch-testing-beauty-products/'],
    ['Choosing a beauty salon', '/guides/choosing-a-beauty-salon/'],
  ],
  'makeup-tanning': [
    ['Reading beauty product labels', '/guides/reading-beauty-product-labels/'],
    ['Patch testing beauty products', '/guides/patch-testing-beauty-products/'],
    ['Makeup hygiene and eye safety', '/guides/makeup-hygiene-and-eye-safety/'],
  ],
  'massage-body': [
    ['Stress and tension', '/guides/stress-and-tension/'],
    ['Preparing for a beauty treatment', '/guides/preparing-for-a-beauty-treatment/'],
    ['Choosing a beauty salon', '/guides/choosing-a-beauty-salon/'],
  ],
  nails: [
    ['Nail care between manicures', '/guides/nail-care-between-manicures/'],
    ['Gel nails and acrylate allergy', '/guides/gel-nails-and-acrylate-allergy/'],
    ['Salon hygiene and tool safety', '/guides/salon-hygiene-and-tool-safety/'],
  ],
};

const concernTreatmentLinks = {
  'melasma-and-hyperpigmentation': [
    ['Chemical peel', '/treatments/facials-skin/chemical-peel/'],
    ['Microneedling', '/treatments/facials-skin/microneedling/'],
  ],
  'uneven-tone-or-texture': [
    ['Chemical peel', '/treatments/facials-skin/chemical-peel/'],
    ['Microdermabrasion', '/treatments/facials-skin/microdermabrasion/'],
    ['Microneedling', '/treatments/facials-skin/microneedling/'],
  ],
  'dry-or-dull-skin': [
    ['Hydrating facial', '/treatments/facials-skin/hydrating-facial/'],
    ['Classic facial', '/treatments/facials-skin/classic-facial/'],
  ],
  'acne-and-breakouts': [
    ['Deep-cleansing facial', '/treatments/facials-skin/deep-cleansing-facial/'],
    ['LED light therapy', '/treatments/facials-skin/led-light-therapy/'],
  ],
  'breakouts-and-congestion': [
    ['Deep-cleansing facial', '/treatments/facials-skin/deep-cleansing-facial/'],
    ['LED light therapy', '/treatments/facials-skin/led-light-therapy/'],
  ],
  'unwanted-hair': [
    ['Laser hair removal', '/treatments/hair-removal/laser-hair-removal/'],
    ['Waxing', '/treatments/hair-removal/waxing/'],
    ['Threading', '/treatments/hair-removal/threading/'],
  ],
  'frizzy-or-damaged-hair': [
    ['Conditioning treatment', '/treatments/hair/conditioning-treatment/'],
    ['Keratin smoothing', '/treatments/hair/keratin-smoothing/'],
    ['Cut and style', '/treatments/hair/cut-and-style/'],
  ],
  'stress-and-tension': [
    ['Swedish massage', '/treatments/massage-body/swedish-massage/'],
    ['Deep tissue massage', '/treatments/massage-body/deep-tissue-massage/'],
    ['Aromatherapy massage', '/treatments/massage-body/aromatherapy-massage/'],
  ],
  'lash-care-between-appointments': [
    ['Lash extensions', '/treatments/brows-lashes/lash-extensions/'],
    ['Lash lift', '/treatments/brows-lashes/lash-lift/'],
    ['Lash tint', '/treatments/brows-lashes/lash-tint/'],
  ],
};

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[char]));
}

function decodeHtml(value) {
  return value
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ');
}

function stripHtml(value) {
  return decodeHtml(value.replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
}

function getParagraphAfterHeading(html, heading) {
  const escaped = heading.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = html.match(new RegExp(`<h[23]\\b[^>]*>\\s*${escaped}\\s*<\\/h[23]>\\s*<p\\b[^>]*>([\\s\\S]*?)<\\/p>`, 'i'));
  return match ? match[1] : '';
}

function getStrongValue(html, label) {
  const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = html.match(new RegExp(`<strong>\\s*${escaped}\\s*:\\s*<\\/strong>\\s*([^<]+)`, 'i'));
  return match ? stripHtml(match[1]) : '';
}

function upsertMeta(html, key, value, attribute) {
  const escapedValue = escapeHtml(value);
  const pattern = new RegExp(`<meta\\b(?=[^>]*\\b${attribute}=["']${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}["'])[^>]*>`, 'i');
  const tag = `<meta ${attribute}="${escapeHtml(key)}" content="${escapedValue}"/>`;
  return pattern.test(html) ? html.replace(pattern, tag) : html.replace(/<\/head>/i, `${tag}</head>`);
}

function updateWebPageSchema(html, name, description) {
  return html.replace(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>[\s\S]*?<\/script>/gi, block => {
    const jsonStart = block.indexOf('>') + 1;
    const jsonEnd = block.toLowerCase().lastIndexOf('</script>');
    const raw = block.slice(jsonStart, jsonEnd).trim();
    try {
      const data = JSON.parse(raw);
      if (data && data['@type'] === 'WebPage') {
        data.name = `${name} guide: what to expect, provider checks and aftercare`;
        data.description = description;
        data.dateModified = modifiedDate;
        return block.slice(0, jsonStart) + JSON.stringify(data) + block.slice(jsonEnd);
      }
    } catch (error) {
      // Preserve unrelated or non-JSON-LD scripts unchanged; the audit script checks them.
    }
    return block;
  });
}

function linksMarkup(links) {
  return links.map(([label, href]) => `<li><a href="${href}">${escapeHtml(label)}</a></li>`).join('');
}

function treatmentQuestions(name, suit, typicalTime, upkeep, beforeBooking, provider, aftercare) {
  const safeName = escapeHtml(name);
  const safeSuit = escapeHtml(suit || 'The intended service and outcome should be discussed during a consultation.');
  const safeTime = escapeHtml(typicalTime || 'Timing varies by provider and the exact service agreed.');
  const safeUpkeep = escapeHtml(upkeep || 'The guide does not give a standard maintenance interval; ask the provider what is realistic for the method being offered.');
  const safetyAnswer = [beforeBooking, provider]
    .filter(Boolean)
    .map(escapeHtml)
    .join(' ');
  const safeSafety = safetyAnswer || 'Ask who will perform the service, what method and products will be used, what training is relevant, and what the total price includes.';
  const safeAftercare = escapeHtml(aftercare || 'Ask for written, service-specific aftercare instructions before you leave.');
  return `<section class="notice treatment-questions" id="common-questions" aria-labelledby="common-questions-title">
<h2 id="common-questions-title">Common questions about ${safeName.toLowerCase()}</h2>
<div class="faq"><h3>Who might consider ${safeName.toLowerCase()}?</h3><p>The guide describes this service as relevant to: ${safeSuit} This is general information, not an assessment of individual suitability.</p></div>
<div class="faq"><h3>How long does ${safeName.toLowerCase()} take?</h3><p>The typical appointment time listed in this guide is ${safeTime} Confirm the duration, consultation time and any follow-up before booking.</p></div>
<div class="faq"><h3>How often is ${safeName.toLowerCase()} repeated?</h3><p>The guide lists the upkeep or duration as: ${safeUpkeep} This is a reference only; the appropriate schedule depends on the exact service and individual circumstances.</p></div>
<div class="faq"><h3>What should I check before booking ${safeName.toLowerCase()}?</h3><p>${safeSafety} Ask for the full price, written preparation advice and aftercare, and take time to compare options before deciding.</p></div>
<div class="faq"><h3>What should I know about aftercare?</h3><p>${safeAftercare} Contact an appropriately qualified health professional if symptoms are severe, new or persistent.</p></div>
</section>`;
}

function updateTreatmentPage(file) {
  let html = fs.readFileSync(file, 'utf8');
  const relative = path.relative(path.join(root, 'treatments'), file).split(path.sep);
  if (relative.length !== 3 || relative[2] !== 'index.html') return false;
  if (html.includes('id="common-questions"')) return false;

  const h1Match = html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i);
  if (!h1Match) return false;
  const name = stripHtml(h1Match[1]);
  const whatHtml = getParagraphAfterHeading(html, 'What happens');
  const timingHtml = getParagraphAfterHeading(html, 'Timing and checks');
  const providerHtml = getParagraphAfterHeading(html, 'Choosing a provider');
  const aftercareHtml = getParagraphAfterHeading(html, 'Aftercare');
  const suitHtml = getParagraphAfterHeading(html, 'Who it may suit');
  const what = stripHtml(whatHtml);
  const provider = stripHtml(providerHtml);
  const aftercare = stripHtml(aftercareHtml);
  const suit = stripHtml(suitHtml);
  const typicalTime = getStrongValue(timingHtml, 'Typical time');
  const upkeep = getStrongValue(timingHtml, 'Upkeep or duration');
  const beforeBooking = getStrongValue(timingHtml, 'Before booking');
  if (!what) return false;

  const title = `${name} guide: what to expect | Crazed Beauty`;
  const description = `${name}: ${what} Read about typical appointment time, suitability, provider checks and aftercare.`;
  html = html.replace(/<title\b[^>]*>[\s\S]*?<\/title>/i, `<title>${escapeHtml(title)}</title>`);
  html = upsertMeta(html, 'description', description, 'name');
  html = upsertMeta(html, 'og:title', title, 'property');
  html = upsertMeta(html, 'og:description', description, 'property');
  html = upsertMeta(html, 'twitter:title', title, 'name');
  html = upsertMeta(html, 'twitter:description', description, 'name');
  html = upsertMeta(html, 'article:modified_time', `${modifiedDate}T00:00:00Z`, 'property');
  html = updateWebPageSchema(html, name, description);

  const timeText = typicalTime ? ` Typical appointment time: ${typicalTime}.` : '';
  const directAnswer = `<p class="lede treatment-answer">At a glance: ${escapeHtml(what)}${escapeHtml(timeText)}</p>`;
  html = html.replace(h1Match[0], `${h1Match[0]}${directAnswer}`);

  const category = relative[0];
  const links = categoryGuides[category] || [];
  const relatedMarkup = links.length
    ? `<section class="notice related-concerns" id="related-concerns"><h2>Related concerns and practical guides</h2><p>These guides help you understand related concerns and prepare questions for a consultation. They do not establish that a particular treatment is suitable for you.</p><ul>${linksMarkup(links)}</ul></section>`
    : '';
  const faqMarkup = treatmentQuestions(name, suit, typicalTime, upkeep, beforeBooking, provider, aftercare);
  const insertBefore = /<section\b[^>]*id=["']local-price-booking["'][^>]*>/i;
  if (insertBefore.test(html)) {
    html = html.replace(insertBefore, `${relatedMarkup}${faqMarkup}$&`);
  } else {
    html = html.replace(/<\/main>/i, `${relatedMarkup}${faqMarkup}</main>`);
  }

  fs.writeFileSync(file, html);
  return true;
}

function updateConcernGuide(file) {
  let html = fs.readFileSync(file, 'utf8');
  const slug = path.basename(path.dirname(file));
  const links = concernTreatmentLinks[slug];
  if (!links || html.includes('id="related-treatment-guides"')) return false;
  const section = `<section class="notice related-treatment-guides" id="related-treatment-guides"><h2>Related treatment guides</h2><p>These pages describe services and booking questions, not a diagnosis or a recommendation. Discuss suitability and risks with an appropriately qualified practitioner.</p><ul>${linksMarkup(links)}</ul></section>`;
  if (!/<\/main>/i.test(html)) return false;
  html = html.replace(/<\/main>/i, `${section}</main>`);
  fs.writeFileSync(file, html);
  return true;
}

function createEditorialPolicy() {
  const directory = path.join(root, 'editorial-policy');
  fs.mkdirSync(directory, { recursive: true });
  const file = path.join(directory, 'index.html');
  if (fs.existsSync(file)) return false;
  const title = 'Editorial standards, sources and directory data | Crazed Beauty';
  const description = 'How Crazed Beauty presents beauty information, uses sources, describes directory data, handles commercial links and communicates limits and updates.';
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width, initial-scale=1"/>
<title>${title}</title><meta name="description" content="${description}"/><link rel="canonical" href="${siteUrl}/editorial-policy/"/>
<meta property="og:type" content="article"/><meta property="og:title" content="${title}"/><meta property="og:description" content="${description}"/><meta property="og:url" content="${siteUrl}/editorial-policy/"/>
<meta name="twitter:card" content="summary"/><meta name="twitter:title" content="${title}"/><meta name="twitter:description" content="${description}"/>
<script type="application/ld+json">${JSON.stringify({
    '@context': 'https://schema.org', '@type': 'WebPage', name: title, description,
    url: `${siteUrl}/editorial-policy/`, inLanguage: 'en', dateModified: modifiedDate,
  })}</script>
<script type="application/ld+json">${JSON.stringify({
    '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${siteUrl}/` },
      { '@type': 'ListItem', position: 2, name: 'Editorial standards', item: `${siteUrl}/editorial-policy/` },
    ],
  })}</script>
<link rel="stylesheet" href="/site-enhancements.css"/><link rel="alternate" hreflang="en" href="${siteUrl}/editorial-policy/"/><link rel="alternate" hreflang="x-default" href="${siteUrl}/editorial-policy/"/><script defer src="/site-search.js"></script></head>
<body><a class="skip-link" href="#main-content">Skip to content</a>
<nav aria-label="Main navigation" class="site-nav"><a class="site-brand" href="/" aria-label="Crazed Beauty home">CRAZED BEAUTY</a><button aria-controls="primary-navigation" aria-expanded="false" class="site-nav-toggle" type="button">Menu</button><div class="site-nav-links" id="primary-navigation"><a class="site-nav-primary" href="/">Find a beautician</a><a class="site-nav-primary" href="/treatments/">Treatments</a><a class="site-nav-primary" href="/guides/">Guides</a><a class="site-nav-primary" href="/treatment-prices/">Prices</a><a class="site-nav-primary" href="/beauty-news/">Latest articles</a><a class="site-nav-primary" href="/london/">London treatments</a><details class="nav-explore"><summary>Explore</summary><div class="nav-explore-links"><a href="/everything/">Everything</a><a href="/sitemap/">Site map</a><a href="/editorial-policy/" aria-current="page">Editorial standards</a><a href="/industry-institutions/">Industry institutions</a><a href="/practitioners/">Practitioners</a></div></details></div><details class="language-switcher"><summary>Language</summary><div class="language-options"><a href="/" hreflang="en" lang="en">English</a><a href="/fr/" hreflang="fr" lang="fr">Français</a><a href="/es/" hreflang="es" lang="es">Español</a><a href="/de/" hreflang="de" lang="de">Deutsch</a><a href="/ar/" hreflang="ar" lang="ar">العربية</a><a href="/zh/" hreflang="zh" lang="zh">中文</a><a href="/it/" hreflang="it" lang="it">Italiano</a><a href="/pt/" hreflang="pt" lang="pt">Português</a><a href="/ru/" hreflang="ru" lang="ru">Русский</a></div></details><form action="/search/" class="site-search-form" method="get" role="search"><label class="visually-hidden" for="site-search-input">Search Crazed Beauty</label><input autocomplete="off" id="site-search-input" name="q" placeholder="Search products, brands, guides and treatments" type="search"/><button type="submit">Search</button></form></nav>
<main id="main-content" class="wrap"><p class="crumb"><a href="/">Home</a> / Editorial standards</p><header class="hero"><p class="eyebrow">About this site</p><h1>Editorial standards, sources and directory data</h1><p class="lede">Crazed Beauty is a beauty information and discovery directory. This page explains what the site does and does not verify, how readers should interpret its guides and listings, and how commercial links are identified.</p></header>
<section><h2>What this site is</h2><p>Crazed Beauty publishes general beauty information, treatment explainers, consumer guides and links to public provider information. The site is intended to help readers compare questions, services and sources; it is not a medical service, regulator, professional register or booking agent.</p><p>Beauty services can differ by provider, location, product, device and practitioner. A treatment name or photograph does not establish a standard method, outcome, price or suitability for an individual.</p></section>
<section><h2>Authors, expertise and medical review</h2><p>Unless a page explicitly names a qualified reviewer and describes their relevant credentials, readers should not assume that it has been medically reviewed. The supplied site does not provide verified individual author biographies or reviewer credentials for every article. We do not invent professional qualifications or imply clinical endorsement.</p><p>Information about clinical or invasive procedures is general consumer education, not diagnosis or personal medical advice. Readers should discuss risks, alternatives, medicines, health history and aftercare with an appropriately qualified practitioner, and consult a healthcare professional about symptoms or medical concerns.</p></section>
<section><h2>Sources and fact checking</h2><p>For health and safety topics, prefer primary or authoritative sources such as the NHS, recognised professional bodies, regulators, product labels and peer-reviewed research. For prices, opening hours, menus and booking terms, the relevant provider's current published information is the appropriate source. A public listing or search result is not enough to establish that a detail is current.</p><p>Some pages include source links and dates for price examples or other time-sensitive details. Treat published prices as snapshots rather than averages, quotations or live feeds unless a page explicitly says otherwise. Follow the current product label, provider instructions and applicable local rules.</p></section>
<section><h2>Directory data and provider verification</h2><p>The nearby finder uses public OpenStreetMap data. Records may be incomplete, duplicated, misplaced or out of date. A listing does not confirm that a business offers a particular treatment, holds a specific qualification, is open now, has an available appointment or has a particular price. Confirm all relevant details directly with the provider before travelling or paying.</p><p>Crazed Beauty does not claim ownership of the listed businesses or their Google Business Profiles. Listings are discovery references, not endorsements or verified reviews. Provider-specific structured data is not published unless the site has accurate, page-specific information and a clear basis for representing that business.</p></section>
<section><h2>Commercial links and independence</h2><p>Some pages contain affiliate search links. Where present, they are labelled as sponsored or affiliate links and accompanied by a disclosure. A commercial link is not evidence that a product has been tested, independently recommended or endorsed. Check the seller, product details, ingredients, instructions and suitability before purchase.</p><p>Creator profiles and social posts are included for editorial discovery. Inclusion is not an endorsement, credential check, partnership or ranking. Paid, gifted or affiliate relationships should be disclosed by the relevant publisher or creator.</p></section>
<section><h2>Corrections and updates</h2><p>Time-sensitive material—such as local prices, service menus, platform features and regulatory requirements—can change. Check the source linked from the relevant page and confirm important details with the provider or authority. When a material change is made to a page, its visible update date and metadata should be updated together.</p><p>The site owner should publish a verified contact route for correction requests and editorial enquiries before launch. No contact email or correction form was present in the supplied archive, so none has been invented here.</p></section>
<section class="notice"><h2>Useful starting points</h2><ul><li><a href="/guides/choosing-a-cosmetic-procedure-safely/">Choosing a cosmetic procedure safely</a></li><li><a href="/guides/choosing-a-beauty-salon/">Choosing a beauty salon</a></li><li><a href="/guides/beauty-product-safety-and-reactions-reporting/">Beauty product safety and reactions</a></li><li><a href="/treatment-prices/">Published London treatment price examples</a></li><li><a href="/sitemap/">Browse the site map</a></li></ul></section></main>
<footer class="wrap"><p class="small"><a href="/">Home</a> · <a href="/guides/">Guides</a> · <a href="/treatments/">Treatments</a> · <a href="/editorial-policy/">Editorial standards</a></p><p class="small">Treatment information is general, not medical advice. Provider listings may be incomplete or out of date.</p></footer></body></html>`;
  fs.writeFileSync(file, html);
  return true;
}

function updateHomepage() {
  const file = path.join(root, 'index.html');
  let html = fs.readFileSync(file, 'utf8');
  const start = html.indexOf('<section id="new-discovery-links">');
  if (start >= 0 && !html.includes('id="home-concern-links"')) {
    const end = html.indexOf('</section>', start);
    if (end >= 0) {
      const add = `<section id="home-concern-links"><h2>Start with a beauty concern</h2><p>Explore practical guides to common questions, then compare treatment descriptions and discuss individual suitability with a qualified provider.</p><div class="grid"><article class="card"><h3><a href="/guides/acne-and-breakouts/">Acne and breakouts</a></h3><p>Understand common breakout concerns and cautious care options.</p></article><article class="card"><h3><a href="/guides/melasma-and-hyperpigmentation/">Pigmentation and dark patches</a></h3><p>Learn why pigmentation needs careful assessment and sun protection.</p></article><article class="card"><h3><a href="/guides/unwanted-hair/">Unwanted hair</a></h3><p>Compare hair-removal methods and questions to ask before booking.</p></article><article class="card"><h3><a href="/guides/frizzy-or-damaged-hair/">Frizzy or damaged hair</a></h3><p>Explore hair-care choices and ways to reduce unnecessary stress on hair.</p></article></div></section>`;
      html = html.slice(0, end + '</section>'.length) + add + html.slice(end + '</section>'.length);
    }
  }
  if (!html.includes('href="/editorial-policy/"')) {
    html = html.replace(/<\/footer>/i, `<p class="small"><a href="/editorial-policy/">Editorial standards, sources and directory data</a></p></footer>`);
  }
  fs.writeFileSync(file, html);
}

function addEditorialLinkToTreatmentPages() {
  const base = path.join(root, 'treatments');
  for (const file of walkHtml(base)) {
    const relative = path.relative(base, file).split(path.sep);
    if (relative.length !== 3 || relative[2] !== 'index.html') continue;
    let html = fs.readFileSync(file, 'utf8');
    if (html.includes('href="/editorial-policy/"')) continue;
    html = html.replace(/<\/footer>/i, `<p class="small"><a href="/editorial-policy/">Editorial standards, sources and directory data</a></p></footer>`);
    fs.writeFileSync(file, html);
  }
}

function addEditorialPolicyToSharedNavigation() {
  let updated = 0;
  for (const file of walkHtml(root)) {
    let html = fs.readFileSync(file, 'utf8');
    const navPattern = /(<div class="nav-explore-links">[\s\S]*?)(<\/div>)/i;
    const match = html.match(navPattern);
    if (!match || match[1].includes('href="/editorial-policy/"')) continue;
    html = html.replace(navPattern, `$1<a href="/editorial-policy/">Editorial standards</a>$2`);
    fs.writeFileSync(file, html);
    updated += 1;
  }
  return updated;
}

function walkHtml(directory) {
  const files = [];
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...walkHtml(fullPath));
    else if (entry.isFile() && entry.name.endsWith('.html')) files.push(fullPath);
  }
  return files;
}

let treatmentUpdated = 0;
for (const file of walkHtml(path.join(root, 'treatments'))) {
  if (updateTreatmentPage(file)) treatmentUpdated += 1;
}

let concernUpdated = 0;
for (const slug of Object.keys(concernTreatmentLinks)) {
  const file = path.join(root, 'guides', slug, 'index.html');
  if (fs.existsSync(file) && updateConcernGuide(file)) concernUpdated += 1;
}

const editorialPolicyCreated = createEditorialPolicy();
updateHomepage();
addEditorialLinkToTreatmentPages();
const editorialNavUpdated = addEditorialPolicyToSharedNavigation();

console.log(`Updated ${treatmentUpdated} English treatment guides and ${concernUpdated} concern-guide clusters.`);
console.log(`Added the editorial policy to ${editorialNavUpdated} shared navigation menus.`);
console.log(`Editorial policy ${editorialPolicyCreated ? 'created' : 'already present'} at /editorial-policy/.`);
console.log(`Content modification date: ${modifiedDate}.`);
