const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const directoryPath = path.join(root, "creators", "index.html");
const dataPath = path.join(root, "creators", "creators.json");
const profilesRoot = path.join(root, "creators", "profiles");
const directoryScriptPath = path.join(root, "creator-directory.js");
const siteUrl = "https://crazedbeauty.com";
const allowedHosts = new Set(["instagram.com", "www.instagram.com", "tiktok.com", "www.tiktok.com", "youtube.com", "www.youtube.com"]);
const pageSize = 24;

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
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
  if (normalized.includes("nail")) return [["/treatments/nails/", "Nail treatments"], ["/red-nails-paris/", "Red nails in Paris"]];
  if (normalized.includes("hair") || normalized.includes("curl")) return [["/treatments/hair/", "Hair treatments"], ["/guides/wash-day-hair-routine/", "Wash-day hair routine"]];
  if (normalized.includes("makeup") || normalized.includes("make-up")) return [["/treatments/makeup-tanning/", "Makeup and tanning"], ["/guides/build-a-basic-makeup-kit/", "Building a basic makeup kit"]];
  if (normalized.includes("skin")) return [["/treatments/facials-skin/", "Skin treatments"], ["/guides/simple-skincare-routine/", "A simple skincare routine"]];
  return [["/treatments/", "Beauty treatments"], ["/guides/", "Beauty guides"]];
}

function validateCreators(creators) {
  if (!Array.isArray(creators)) throw new Error("creators/creators.json must contain an array");
  const slugs = new Set();
  const urls = new Set();
  for (const [index, creator] of creators.entries()) {
    const label = `Creator row ${index + 1}`;
    for (const field of ["name", "focus", "profileUrl"]) {
      if (typeof creator[field] !== "string" || !creator[field].trim()) throw new Error(`${label} is missing ${field}`);
    }
    let profile;
    try { profile = new URL(creator.profileUrl); } catch { throw new Error(`${label} has an invalid profileUrl`); }
    if (profile.protocol !== "https:" || !allowedHosts.has(profile.hostname.toLowerCase())) throw new Error(`${label} must link to a public Instagram, TikTok or YouTube HTTPS profile`);
    const platform = platformFor(creator.profileUrl);
    const pathnameParts = profile.pathname.split("/").filter(Boolean);
    const handle = (pathnameParts.at(-1) || "").replace(/^@/, "");
    const derivedSlug = handle.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    const slug = (creator.slug || derivedSlug).toLowerCase();
    if (!slug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) throw new Error(`${label} has an invalid slug`);
    const canonicalProfileUrl = profile.toString().replace(/\/$/, "").toLowerCase();
    if (slugs.has(slug)) throw new Error(`Duplicate profile slug: ${slug}`);
    if (urls.has(canonicalProfileUrl)) throw new Error(`Duplicate public profile URL: ${creator.profileUrl}`);
    slugs.add(slug);
    urls.add(canonicalProfileUrl);
    creator.slug = slug;
    creator.platform = platform;
    creator.category = (creator.category || creator.focus || "Beauty").trim();
    creator.summary = (creator.summary || "").trim();
    creator.sourceUrl = (creator.sourceUrl || "").trim();
    creator.sourceLabel = (creator.sourceLabel || "").trim();
    if (creator.sourceUrl) {
      let source;
      try { source = new URL(creator.sourceUrl); } catch { throw new Error(`${label} has an invalid sourceUrl`); }
      if (!(["http:", "https:"].includes(source.protocol))) throw new Error(`${label} sourceUrl must use HTTP or HTTPS`);
    }
  }
}

function createProfilePage(creator, navigation, footer) {
  const canonical = `${siteUrl}/creators/profiles/${creator.slug}/`;
  const title = `${creator.name} | Beauty Creator Bio`;
  const description = `An editorial directory profile for ${creator.name}, listed for ${creator.focus}. Find their public ${creator.platform} channel and related beauty guides.`;
  const summary = creator.summary || `${creator.name} is included in the Crazed Beauty creator directory under ${creator.focus}. This page links to the creator's public channel for their current posts and self-description.`;
  const sourceNote = creator.sourceUrl
    ? `<p class="small">Directory context: <a href="${escapeHtml(creator.sourceUrl)}" rel="noopener noreferrer" target="_blank">${escapeHtml(creator.sourceLabel || "Public editorial source")}</a>. This source provides context for the listing; use the creator's own page for current information.</p>`
    : `<p class="small">Listing source: the public ${escapeHtml(creator.platform)} profile linked above. The directory records a topic association, not a ranking or independent assessment.</p>`;
  const related = relatedLinks(creator.focus).map(([href, label]) => `<li><a href="${href}">${escapeHtml(label)}</a></li>`).join("");
  const schema = JSON.stringify({ "@context": "https://schema.org", "@type": "WebPage", name: `${creator.name} — creator bio`, description, url: canonical, inLanguage: "en" }).replace(/</g, "\\u003c");
  const breadcrumb = JSON.stringify({ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
    { "@type": "ListItem", position: 1, name: "Home", item: `${siteUrl}/` },
    { "@type": "ListItem", position: 2, name: "Creators", item: `${siteUrl}/creators/` },
    { "@type": "ListItem", position: 3, name: creator.name, item: canonical },
  ] }).replace(/</g, "\\u003c");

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
<a class="skip-link" href="#main-content">Skip to content</a>${navigation}
<main id="main-content" class="wrap">
<p class="crumb"><a href="/">Home</a> / <a href="/creators/">Creators</a> / ${escapeHtml(creator.name)}</p>
<header class="hero">
<p class="eyebrow">${escapeHtml(creator.platform)} creator profile</p>
<h1>${escapeHtml(creator.name)}</h1>
<p class="lede">${escapeHtml(summary)}</p>
<p><a class="cta" href="${escapeHtml(creator.profileUrl)}" rel="noopener noreferrer" target="_blank">View public ${escapeHtml(creator.platform)} profile</a></p>
</header>
<section>
<h2>Directory focus</h2>
<p>This listing groups the public channel under <strong>${escapeHtml(creator.focus)}</strong>. It is a navigation aid, not a claim that the creator holds a professional qualification or provides a regulated service.</p>
${sourceNote}
<p>For current posts, projects and self-description, refer to the creator's own public ${escapeHtml(creator.platform)} page. Social pages can change or become private.</p>
</section>
<section>
<h2>How to assess creator content</h2>
<p>Check publication dates, sponsorship and affiliate disclosures, and the context behind any before-and-after image. A personal routine, tutorial or product opinion is not the same as independent evidence or personalised professional advice.</p>
<p>For clinical or health-related questions, consult an appropriately qualified healthcare professional. Verify professional registration with the relevant official regulator rather than relying on a social-media bio.</p>
</section>
<section class="notice">
<h2>Editorial scope and verification</h2>
<p>This page is an independent directory listing, not an endorsement, ranking, representation or claim of partnership. Crazed Beauty has not verified every claim or credential displayed on the linked profile. Inclusion does not imply that the creator is currently active, available for collaboration or based in a particular location.</p>
<p>For a salon service, ask the provider about the exact method, products, suitability, total price and aftercare before booking.</p>
</section>
<section>
<h2>Related Crazed Beauty pages</h2>
<ul>${related}</ul>
<p><a href="/creators/">Return to the creator directory</a>.</p>
</section>
</main>
${footer}
</body>
</html>
`;
}

const creators = JSON.parse(fs.readFileSync(dataPath, "utf8"));
validateCreators(creators);
creators.sort((a, b) => a.name.localeCompare(b.name, "en", { sensitivity: "base" }));
fs.writeFileSync(dataPath, `${JSON.stringify(creators, null, 2)}\n`);

let directoryHtml = fs.readFileSync(directoryPath, "utf8");
const navigation = directoryHtml.match(/<nav aria-label="Main navigation"[\s\S]*?<\/nav>/i)?.[0];
if (!navigation) throw new Error("The creator directory must contain shared navigation");
const footer = `<footer class="wrap">
<p class="small">Independent editorial creator information. Check each linked profile for current self-description, posts and disclosures; no creator is endorsed or partnered with Crazed Beauty by this listing.</p>
<p class="small"><a href="/creators/">Creator directory</a> · <a href="/guides/">Beauty guides</a> · <a href="/treatments/">Beauty treatments</a></p>
<div class="lang-list"><a href="/" lang="en">English</a><a href="/fr/" lang="fr">Français</a><a href="/es/" lang="es">Español</a><a href="/de/" lang="de">Deutsch</a><a href="/ar/" lang="ar">العربية</a><a href="/zh/" lang="zh">中文</a><a href="/it/" lang="it">Italiano</a><a href="/pt/" lang="pt">Português</a><a href="/ru/" lang="ru">Русский</a></div>
</footer>`;

const cards = creators.slice(0, pageSize).map(creator => `<article class="card creator-card">
<h3><a href="/creators/profiles/${escapeHtml(creator.slug)}/">${escapeHtml(creator.name)}</a></h3>
<p>${escapeHtml(creator.focus)}</p>
<p class="small"><a href="${escapeHtml(creator.profileUrl)}" target="_blank" rel="noopener noreferrer">View public ${escapeHtml(creator.platform)} profile</a></p>
</article>`).join("");
const directorySection = `<section id="creator-directory" aria-labelledby="creator-directory-title">
<h2 id="creator-directory-title">Creator directory</h2>
<p class="lede">Search the directory by creator name or topic. Filter by focus area and platform, then move through the results page by page.</p>
<div class="creator-directory-tools">
<div class="creator-directory-field"><label for="creator-query">Search profiles</label><input id="creator-query" type="search" autocomplete="off" placeholder="Name, skincare, makeup, hair…"/></div>
<div class="creator-directory-field"><label for="creator-category">Focus area</label><select id="creator-category"><option value="">All focus areas</option></select></div>
<div class="creator-directory-field"><label for="creator-platform">Platform</label><select id="creator-platform"><option value="">All platforms</option><option>Instagram</option><option>TikTok</option><option>YouTube</option></select></div>
</div>
<p id="creator-directory-count" class="small" aria-live="polite">Loading ${creators.length} creator profiles…</p>
<div id="creator-directory-grid" class="grid creator-directory-grid">${cards || "<p>No creator profiles are listed yet.</p>"}</div>
<nav class="creator-pagination" aria-label="Creator directory pages">
<button id="creator-page-prev" type="button" disabled>Previous</button>
<span id="creator-page-status" aria-live="polite">Page 1</span>
<button id="creator-page-next" type="button"${creators.length <= pageSize ? " disabled" : ""}>Next</button>
</nav>
<p class="small">Listings link to public channels and are provided for discovery, not endorsement or qualification verification. Profiles may change over time.</p>
</section>`;

const startMarker = "<!-- CREATOR_DIRECTORY_START -->";
const endMarker = "<!-- CREATOR_DIRECTORY_END -->";
const start = directoryHtml.indexOf(startMarker);
const end = directoryHtml.indexOf(endMarker);
if (start < 0 || end < start) throw new Error("Creator directory markers are missing from creators/index.html");
directoryHtml = directoryHtml.slice(0, start + startMarker.length) + directorySection + directoryHtml.slice(end);
if (!directoryHtml.includes("/creator-directory.js")) directoryHtml = directoryHtml.replace("<script defer src=\"/site-search.js\"></script>", "<script defer src=\"/site-search.js\"></script><script defer src=\"/creator-directory.js\"></script>");
fs.writeFileSync(directoryPath, directoryHtml);



const activeSlugs = new Set();
for (const creator of creators) {
  activeSlugs.add(creator.slug);
  const profileDirectory = path.join(profilesRoot, creator.slug);
  fs.mkdirSync(profileDirectory, { recursive: true });
  fs.writeFileSync(path.join(profileDirectory, "index.html"), createProfilePage(creator, navigation, footer));
}

console.log(`Built ${creators.length} creator profile pages and searchable directory (${pageSize} profiles per page).`);
