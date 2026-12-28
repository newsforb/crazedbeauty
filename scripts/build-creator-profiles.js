const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const directoryPath = path.join(root, "creators", "index.html");
const profilesRoot = path.join(root, "creators", "profiles");
const siteUrl = "https://crazedbeauty.com";
const allowedHosts = new Set([
  "instagram.com",
  "www.instagram.com",
  "tiktok.com",
  "www.tiktok.com",
  "youtube.com",
  "www.youtube.com",
]);

function decodeHtml(text) {
  return text
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;/gi, "'")
    .replace(/&middot;/gi, "·")
    .replace(/&nbsp;/gi, " ");
}

function escapeHtml(text) {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function slugFromProfile(url) {
  const parts = new URL(url).pathname.split("/").filter(Boolean);
  const handle = parts.at(-1).replace(/^@/, "");
  return handle.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function platformFor(url) {
  const host = new URL(url).hostname.toLowerCase();
  if (host.endsWith("instagram.com")) return "Instagram";
  if (host.endsWith("tiktok.com")) return "TikTok";
  if (host.endsWith("youtube.com")) return "YouTube";
  throw new Error(`Unsupported creator profile host: ${host}`);
}

function relatedLinks(focus) {
  const normalized = focus.toLowerCase();
  if (normalized.includes("nail")) {
    return [
      ["/treatments/nails/", "Nail treatments"],
      ["/red-nails-paris/", "Red nails in Paris"],
    ];
  }
  if (normalized.includes("hair") || normalized.includes("curl")) {
    return [
      ["/treatments/hair/", "Hair treatments"],
      ["/guides/wash-day-hair-routine/", "Wash-day hair routine"],
    ];
  }
  if (normalized.includes("makeup") || normalized.includes("make-up")) {
    return [
      ["/treatments/makeup-tanning/", "Makeup and tanning"],
      ["/guides/build-a-basic-makeup-kit/", "Building a basic makeup kit"],
    ];
  }
  if (normalized.includes("skin")) {
    return [
      ["/treatments/facials-skin/", "Skin treatments"],
      ["/guides/simple-skincare-routine/", "A simple skincare routine"],
    ];
  }
  return [
    ["/treatments/", "Beauty treatments"],
    ["/guides/", "Beauty guides"],
  ];
}

function createProfilePage(creator, navigation, footer) {
  const canonical = `${siteUrl}/creators/profiles/${creator.slug}/`;
  const title = `${creator.name} | Beauty Creator Bio`;
  const description = `An editorial bio for ${creator.name}, listed in the Crazed Beauty directory for ${creator.focus}. Find the public ${creator.platform} profile and related beauty guides.`;
  const related = relatedLinks(creator.focus)
    .map(([href, label]) => `<li><a href="${href}">${escapeHtml(label)}</a></li>`)
    .join("");
  const schema = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: `${creator.name} — creator bio`,
    description,
    url: canonical,
    inLanguage: "en",
  }).replace(/</g, "\\u003c");
  const breadcrumb = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: `${siteUrl}/` },
      { "@type": "ListItem", position: 2, name: "Creators", item: `${siteUrl}/creators/` },
      { "@type": "ListItem", position: 3, name: creator.name, item: canonical },
    ],
  }).replace(/</g, "\\u003c");

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1"/>
<title>${escapeHtml(title)}</title>
<meta name="description" content="${escapeHtml(description)}"/>
<link rel="canonical" href="${canonical}"/>
<meta property="og:type" content="profile"/>
<meta property="og:title" content="${escapeHtml(title)}"/>
<meta property="og:description" content="${escapeHtml(description)}"/>
<meta property="og:url" content="${canonical}"/>
<meta name="twitter:card" content="summary"/>
<meta name="twitter:title" content="${escapeHtml(title)}"/>
<meta name="twitter:description" content="${escapeHtml(description)}"/>
<link rel="stylesheet" href="/site-enhancements.css"/>
<link rel="alternate" hreflang="en" href="${canonical}"/>
<link rel="alternate" hreflang="x-default" href="${canonical}"/>
<script type="application/ld+json">${schema}</script>
<script type="application/ld+json">${breadcrumb}</script>
<script defer src="/site-search.js"></script>
</head>
<body>
${navigation}
<main class="wrap">
<p class="crumb"><a href="/">Home</a> / <a href="/creators/">Creators</a> / ${escapeHtml(creator.name)}</p>
<header class="hero">
<p class="eyebrow">${escapeHtml(creator.platform)} creator profile</p>
<h1>${escapeHtml(creator.name)}</h1>
<p class="lede">${escapeHtml(creator.name)} is listed in the Crazed Beauty creator directory for ${escapeHtml(creator.focus)}. This concise editorial bio introduces that public-facing focus and links to the creator's own profile.</p>
<p><a class="cta" href="${escapeHtml(creator.url)}" rel="noopener noreferrer" target="_blank">View public ${escapeHtml(creator.platform)} profile</a></p>
</header>
<section>
<h2>Bio and content focus</h2>
<p>The Crazed Beauty directory describes this creator's focus as <strong>${escapeHtml(creator.focus)}</strong>. That description is the basis for this profile: it helps readers find public beauty content by subject and does not attempt to reconstruct private background or unverified career history.</p>
<p>For the creator's current self-description, recent projects and original posts, use the linked ${escapeHtml(creator.platform)} profile. Social pages can change, become private or remove older posts, so the creator's own current page is the best place to confirm what they presently publish.</p>
</section>
<section>
<h2>How to explore this creator's work</h2>
<p>Start with the topic that brought you here: ${escapeHtml(creator.focus.toLowerCase())}. Check the date and context of each post, and distinguish a personal routine, tutorial or product opinion from professional guidance. A photo or short video may omit preparation, product details, editing, follow-up or the conditions that shaped a result.</p>
<p>Look for clear sponsorship, gifted-product and affiliate disclosures. A creator's recommendation can be useful for discovering a technique or product, but it is not independent proof that the item is suitable for everyone or that a treatment is risk-free.</p>
</section>
<section class="notice">
<h2>Editorial scope and verification</h2>
<p>This page is an independent directory bio, not an endorsement, ranking, representation or claim of partnership. Crazed Beauty has not verified every statement or credential that may appear on the linked profile. A professional title or social-media description is not, by itself, proof of current registration, training or authorisation to provide a regulated service.</p>
<p>For clinical or health-related questions, consult an appropriately qualified healthcare professional and verify credentials with the relevant official regulator. For a salon service, ask the provider about the exact method, products, suitability, price and aftercare.</p>
</section>
<section>
<h2>Related Crazed Beauty pages</h2>
<ul>${related}</ul>
<p><a href="/creators/">Return to the full creator directory</a>.</p>
</section>
</main>
${footer}
</body>
</html>
`;
}

let directoryHtml = fs.readFileSync(directoryPath, "utf8");
const navigation = directoryHtml.match(/<nav aria-label="Main navigation"[\s\S]*?<\/nav>/i)?.[0];
if (!navigation) {
  throw new Error("The creator directory must contain shared navigation");
}
const footer = `<footer class="wrap">
<p class="small">Independent editorial creator information. Check each linked profile for current self-description, posts and disclosures; no creator is endorsed or partnered with Crazed Beauty by this listing.</p>
<p class="small"><a href="/creators/">Creator directory</a> · <a href="/guides/">Beauty guides</a> · <a href="/treatments/">Beauty treatments</a></p>
<div class="lang-list"><a href="/" lang="en">English</a><a href="/fr/" lang="fr">Français</a><a href="/es/" lang="es">Español</a><a href="/de/" lang="de">Deutsch</a><a href="/ar/" lang="ar">العربية</a><a href="/zh/" lang="zh">中文</a><a href="/it/" lang="it">Italiano</a><a href="/pt/" lang="pt">Português</a><a href="/ru/" lang="ru">Русский</a></div>
</footer>`;

const seenSlugs = new Set();
let generated = 0;
directoryHtml = directoryHtml.replace(/<article class="card">([\s\S]*?)<\/article>/gi, (card, body) => {
  if (!/class="profile-links"/i.test(body)) return card;

  const rawName = body.match(/<h3\b[^>]*>([\s\S]*?)<\/h3>/i)?.[1];
  const rawFocus = body.match(/<p\b[^>]*>([\s\S]*?)<\/p>/i)?.[1];
  const profileUrl = body.match(/<div class="profile-links"[\s\S]*?<a\b[^>]*href="(https?:[^"]+)"/i)?.[1];
  if (!rawName || !rawFocus || !profileUrl) {
    throw new Error("A creator card is missing its name, focus or public profile URL");
  }

  const name = decodeHtml(rawName.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
  const focus = decodeHtml(rawFocus.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
  const profile = new URL(profileUrl);
  if (!allowedHosts.has(profile.hostname.toLowerCase())) {
    throw new Error(`Unapproved profile host for ${name}: ${profile.hostname}`);
  }
  const slug = slugFromProfile(profileUrl);
  if (!slug || seenSlugs.has(slug)) throw new Error(`Duplicate or invalid creator profile slug: ${slug}`);
  seenSlugs.add(slug);
  const creator = { focus, name, platform: platformFor(profileUrl), slug, url: profile.toString() };
  const profileDirectory = path.join(profilesRoot, slug);
  fs.mkdirSync(profileDirectory, { recursive: true });
  fs.writeFileSync(
    path.join(profileDirectory, "index.html"),
    createProfilePage(creator, navigation, footer),
  );

  const bioLink = `<p class="small"><a href="/creators/profiles/${slug}/">Read ${escapeHtml(name)}'s bio</a></p>`;
  generated++;
  return `<article class="card">${body}${body.includes(`/creators/profiles/${slug}/`) ? "" : bioLink}</article>`;
});

if (generated !== 46) {
  throw new Error(`Expected 46 creator cards; generated ${generated}`);
}
fs.writeFileSync(directoryPath, directoryHtml);
console.log(`Generated ${generated} creator bio pages.`);
