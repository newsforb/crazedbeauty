const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const siteUrl = "https://crazedbeauty.com";
const htmlFiles = [];

function walk(directory) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    if (entry.name === ".git" || entry.name === "node_modules") continue;
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) walk(fullPath);
    else if (entry.name.endsWith(".html")) htmlFiles.push(fullPath);
  }
}

function attributes(tag) {
  const result = {};
  for (const match of tag.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) {
    result[match[1].toLowerCase()] = match[2] ?? match[3];
  }
  return result;
}

function decodeHtml(text) {
  return text
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ");
}

function visibleText(html, limit = 1400) {
  return decodeHtml(html
    .replace(/<script\b[\s\S]*?<\/script>/gi, " ")
    .replace(/<style\b[\s\S]*?<\/style>/gi, " ")
    .replace(/<nav\b[\s\S]*?<\/nav>/gi, " ")
    .replace(/<section\b[^>]*class=["'][^"']*(?:affiliate-products|page-more-detail)[^"']*["'][\s\S]*?<\/section>/gi, " ")
    .replace(/<[^>]+>/g, " "))
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, limit);
}

function isNoindex(html) {
  const robotsTag = [...html.matchAll(/<meta\b[^>]*>/gi)]
    .map(match => match[0])
    .find(tag => attributes(tag).name?.toLowerCase() === "robots");
  return /\bnoindex\b/i.test(robotsTag ? attributes(robotsTag).content || "" : "");
}

function groupedPageCount(groups) {
  return [...groups.values()].reduce((total, categories) =>
    total + [...categories.values()].reduce((subtotal, pages) => subtotal + pages.length, 0), 0);
}

function inlineMainContent(main, idPrefix) {
  return main
    .replace(/<script\b[\s\S]*?<\/script>/gi, "")
    .replace(/<style\b[\s\S]*?<\/style>/gi, "")
    .replace(/<nav\b[\s\S]*?<\/nav>/gi, "")
    .replace(/<iframe\b[^>]*>[\s\S]*?<\/iframe>/gi, '<p class="small">Embedded media is available on the original page.</p>')
    .replace(/<iframe\b[^>]*\/?>/gi, '<p class="small">Embedded media is available on the original page.</p>')
    .replace(/\sid=(["'])([^"']+)\1/gi, (_match, _quote, id) => ` id="${escapeHtml(`${idPrefix}-${id}`)}"`)
    .replace(/\shref=(["'])#([^"']+)\1/gi, (_match, _quote, id) => ` href="#${escapeHtml(`${idPrefix}-${id}`)}"`)
    .replace(/\s(for|aria-labelledby|aria-describedby|aria-controls|aria-owns)=(["'])([^"']+)\2/gi, (_match, name, _quote, ids) =>
      ` ${name}="${escapeHtml(ids.split(/\s+/).map(id => `${idPrefix}-${id}`).join(" "))}"`)
    .replace(/<h1(\s|>)/gi, "<h4$1")
    .replace(/<\/h1>/gi, "</h4>")
    .replace(/<h2(\s|>)/gi, "<h5$1")
    .replace(/<\/h2>/gi, "</h5>")
    .replace(/<h3(\s|>)/gi, "<h6$1")
    .replace(/<\/h3>/gi, "</h6>");
}

function escapeHtml(text) {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

walk(root);
htmlFiles.sort();

const humanSitemapPath = path.join(root, "sitemap", "index.html");
if (htmlFiles.includes(humanSitemapPath)) {
  const languageNames = {
    ar: "العربية",
    de: "Deutsch",
    en: "English",
    es: "Español",
    fr: "Français",
    it: "Italiano",
    pt: "Português",
    ru: "Русский",
    zh: "中文",
  };
  const localeCodes = new Set(Object.keys(languageNames).filter(code => code !== "en"));
  const pagesByLanguage = new Map();

  for (const file of htmlFiles) {
    if (file === humanSitemapPath) continue;
    const html = fs.readFileSync(file, "utf8");
    if (isNoindex(html)) continue;
    const relative = path.relative(root, file).split(path.sep).join("/");
    const titleTag = html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i);
    if (!titleTag) throw new Error(`Missing title in ${relative}`);
    const canonicalTag = [...html.matchAll(/<link\b[^>]*>/gi)]
      .map(match => match[0])
      .find(tag => attributes(tag).rel?.toLowerCase() === "canonical");
    const languageTag = html.match(/<html\b[^>]*>/i);
    const lang = languageTag ? attributes(languageTag[0]).lang || "en" : "en";
    const relativeParts = relative.split("/");
    if (localeCodes.has(relativeParts[0])) relativeParts.shift();
    const category = relativeParts.length === 1 && relativeParts[0] === "index.html"
      ? "home"
      : relativeParts[0]?.replace(/\.html$/, "") || "home";
    const url = canonicalTag
      ? new URL(attributes(canonicalTag).href).pathname
      : `/${relative.replace(/index\.html$/, "")}`;
    const entry = {
      category,
      lang,
      title: visibleText(titleTag[1]),
      url,
    };
    if (!pagesByLanguage.has(lang)) pagesByLanguage.set(lang, new Map());
    const pagesByCategory = pagesByLanguage.get(lang);
    if (!pagesByCategory.has(category)) pagesByCategory.set(category, []);
    pagesByCategory.get(category).push(entry);
  }

  const humanSitemapPageCount = groupedPageCount(pagesByLanguage);
  const groups = [...pagesByLanguage.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([lang, categories]) => {
      const pageCount = [...categories.values()].reduce((sum, pages) => sum + pages.length, 0);
      const categoryMarkup = [...categories.entries()]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([category, pages]) => {
          const label = category === "home"
            ? (lang === "ru" ? "Главная" : "Home")
            : category.replace(/-/g, " ").replace(/\b\w/g, letter => letter.toUpperCase());
          const links = pages
            .sort((a, b) => a.title.localeCompare(b.title))
            .map(page => `<li data-sitemap-item data-search="${escapeHtml(`${page.title} ${page.url}`.toLowerCase())}"><a href="${escapeHtml(page.url)}">${escapeHtml(page.title)}</a></li>`)
            .join("");
          return `<details class="sitemap-category"><summary>${escapeHtml(label)} (${pages.length})</summary><ul>${links}</ul></details>`;
        })
        .join("");
      const languageLabel = languageNames[lang] || lang;
      return `<section class="sitemap-language"><h2>${escapeHtml(languageLabel)} <span class="small">(${pageCount} pages)</span></h2><div class="sitemap-categories">${categoryMarkup}</div></section>`;
    })
    .join("");

  let sitemapHtml = fs.readFileSync(humanSitemapPath, "utf8");
  const main = `<main class="wrap"><header class="hero"><p class="eyebrow">Browse the whole site</p><h1>Site map</h1><p class="lede">Browse pages by language and section, or filter the list by title. The XML sitemap is available for search engines and automated tools.</p></header><section class="sitemap-toolbar" aria-label="Filter sitemap"><label for="sitemap-filter">Filter pages</label><input id="sitemap-filter" type="search" autocomplete="off" placeholder="Type a page title or topic"/><p id="sitemap-count" aria-live="polite">${humanSitemapPageCount} pages listed.</p></section><div class="sitemap-groups">${groups}</div><p class="small"><a href="/sitemap.xml">Open the XML sitemap</a></p></main>`;
  if (!/<main\b[^>]*>[\s\S]*?<\/main>/i.test(sitemapHtml)) {
    throw new Error("The human sitemap page must contain a main element");
  }
  sitemapHtml = sitemapHtml.replace(/<main\b[^>]*>[\s\S]*?<\/main>/i, main);
  fs.writeFileSync(humanSitemapPath, sitemapHtml);
}

const everythingPagePath = path.join(root, "everything", "index.html");
if (htmlFiles.includes(everythingPagePath)) {
  const languageNames = {
    ar: "العربية",
    de: "Deutsch",
    en: "English",
    es: "Español",
    fr: "Français",
    it: "Italiano",
    pt: "Português",
    ru: "Русский",
    zh: "中文",
  };
  const localeCodes = new Set(Object.keys(languageNames).filter(code => code !== "en"));
  const pagesByLanguage = new Map();

  for (const file of htmlFiles) {
    if (file === everythingPagePath) continue;
    const html = fs.readFileSync(file, "utf8");
    if (isNoindex(html)) continue;
    const relative = path.relative(root, file).split(path.sep).join("/");
    const titleTag = html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i);
    if (!titleTag) throw new Error(`Missing title in ${relative}`);
    const descriptionTag = [...html.matchAll(/<meta\b[^>]*>/gi)]
      .map(match => match[0])
      .find(tag => attributes(tag).name?.toLowerCase() === "description");
    const canonicalTag = [...html.matchAll(/<link\b[^>]*>/gi)]
      .map(match => match[0])
      .find(tag => attributes(tag).rel?.toLowerCase() === "canonical");
    const languageTag = html.match(/<html\b[^>]*>/i);
    const lang = languageTag ? attributes(languageTag[0]).lang || "en" : "en";
    const relativeParts = relative.split("/");
    if (localeCodes.has(relativeParts[0])) relativeParts.shift();
    const category = relativeParts.length === 1 && relativeParts[0] === "index.html"
      ? "home"
      : relativeParts[0]?.replace(/\.html$/, "") || "home";
    const url = canonicalTag
      ? new URL(attributes(canonicalTag).href, siteUrl).pathname
      : `/${relative.replace(/index\.html$/, "")}`;
    const main = (html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i) || [null, ""])[1];
    const preview = descriptionTag
      ? decodeHtml(attributes(descriptionTag).content || "")
      : visibleText(main || "");
    if (url === "/search/" || url === "/sitemap/") continue;
    const entry = {
      category,
      lang,
      preview: preview.replace(/\s+/g, " ").trim().slice(0, 240),
      title: visibleText(titleTag[1]),
      url,
      isCreatorProfile: url.startsWith("/creators/profiles/"),
    };
    if (!pagesByLanguage.has(lang)) pagesByLanguage.set(lang, new Map());
    const pagesByCategory = pagesByLanguage.get(lang);
    if (!pagesByCategory.has(category)) pagesByCategory.set(category, []);
    pagesByCategory.get(category).push(entry);
  }

  const directoryPageCount = groupedPageCount(pagesByLanguage);
  const groups = [...pagesByLanguage.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([lang, categories]) => {
      const pageCount = [...categories.values()].reduce((sum, pages) => sum + pages.length, 0);
      const categoryMarkup = [...categories.entries()]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([category, pages]) => {
          const label = category === "home"
            ? (lang === "ru" ? "Главная" : "Home")
            : category.replace(/-/g, " ").replace(/\b\w/g, letter => letter.toUpperCase());
          const links = pages
            .sort((a, b) => a.title.localeCompare(b.title))
            .map(page => {
              const preview = page.preview ? `<p class="mega-preview">${escapeHtml(page.preview)}</p>` : "";
              const label = page.isCreatorProfile ? "Open creator profile" : "Read the full page";
              return `<li data-mega-item><h4><a href="${escapeHtml(page.url)}">${escapeHtml(page.title)}</a></h4>${preview}<p class="small"><a href="${escapeHtml(page.url)}">${label}</a></p></li>`;
            })
            .join("");
          return `<details class="mega-category"><summary>${escapeHtml(label)} (${pages.length})</summary><ul>${links}</ul></details>`;
        })
        .join("");
      const languageLabel = languageNames[lang] || lang;
      return `<section class="mega-language"><h3>${escapeHtml(languageLabel)} <span class="small">(${pageCount} pages)</span></h3><div class="mega-categories">${categoryMarkup}</div></section>`;
    })
    .join("");

  let everythingHtml = fs.readFileSync(everythingPagePath, "utf8");
  const directoryPattern = /<!-- MEGA_DIRECTORY_START -->[\s\S]*?<!-- MEGA_DIRECTORY_END -->/;
  if (!directoryPattern.test(everythingHtml)) {
    throw new Error("The everything page must contain directory generation markers");
  }
  everythingHtml = everythingHtml.replace(directoryPattern, `<!-- MEGA_DIRECTORY_START -->${groups}<!-- MEGA_DIRECTORY_END -->`);
  everythingHtml = everythingHtml.replace(
    /<p id="mega-count"[^>]*>[\s\S]*?<\/p>/i,
    `<p id="mega-count" aria-live="polite">${directoryPageCount} pages listed.</p>`,
  );
  everythingHtml = everythingHtml.replace(
    /<p>The directory below is generated from the site's published HTML pages\.[\s\S]*?<\/p>/i,
    `<p>The directory below is generated from the site's published HTML pages. Expand a language and section to browse page titles and short summaries, then open the original page for the complete guide, sources and interactive features. This index intentionally links to each canonical page instead of duplicating full article text.</p>`,
  );
  fs.writeFileSync(everythingPagePath, everythingHtml);
}

const searchEntries = [];
const sitemapEntries = [];
const sitemapPath = path.join(root, "sitemap.xml");
const previousSitemap = fs.existsSync(sitemapPath) ? fs.readFileSync(sitemapPath, "utf8") : "";
const previousLastmod = new Map();
for (const match of previousSitemap.matchAll(/<url>\s*<loc>([^<]+)<\/loc>\s*<lastmod>([^<]+)<\/lastmod>\s*<\/url>/g)) {
  previousLastmod.set(match[1], match[2]);
}
const today = new Date().toISOString().slice(0, 10);
const xmlEscape = value => String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
for (const file of htmlFiles) {
  const html = fs.readFileSync(file, "utf8");
  const relative = path.relative(root, file).split(path.sep).join("/");
  const directory = relative.replace(/\/index\.html$/, "").replace(/^index\.html$/, "");
  const url = `${siteUrl}/${directory ? `${directory}/` : ""}`;
  const titleTag = html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i);
  if (!titleTag) throw new Error(`Missing title in ${relative}`);
  const descriptionTag = [...html.matchAll(/<meta\b[^>]*>/gi)]
    .map(match => match[0])
    .find(tag => attributes(tag).name?.toLowerCase() === "description");
  const canonicalTag = [...html.matchAll(/<link\b[^>]*>/gi)]
    .map(match => match[0])
    .find(tag => attributes(tag).rel?.toLowerCase() === "canonical");
  const robotsTag = [...html.matchAll(/<meta\b[^>]*>/gi)]
    .map(match => match[0])
    .find(tag => attributes(tag).name?.toLowerCase() === "robots");
  const noindex = /\bnoindex\b/i.test(robotsTag ? attributes(robotsTag).content || "" : "");
  const languageTag = html.match(/<html\b[^>]*>/i);
  const main = (html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i) || [null, ""])[1];

  const titleText = visibleText(titleTag[1]);
  const descriptionText = descriptionTag ? decodeHtml(attributes(descriptionTag).content || "") : "";
  const isCreatorProfile = relative.startsWith("creators/profiles/");
  const canonicalUrl = canonicalTag ? new URL(attributes(canonicalTag).href, siteUrl) : new URL(url);
  const canonicalPath = canonicalUrl.pathname;
  if (!noindex) {
    searchEntries.push({
      title: titleText,
      description: descriptionText,
      content: isCreatorProfile ? `${titleText} ${descriptionText}` : visibleText(main || "", 800),
      url: canonicalPath,
      lang: languageTag ? attributes(languageTag[0]).lang || "en" : "en",
    });

    const modifiedMeta = [...html.matchAll(/<meta\b[^>]*>/gi)]
      .map(match => match[0])
      .find(tag => attributes(tag).property?.toLowerCase() === "article:modified_time");
    const modifiedValue = modifiedMeta ? attributes(modifiedMeta).content : "";
    const schemaDate = (html.match(/"dateModified"\s*:\s*"(\d{4}-\d{2}-\d{2})"/) || [])[1] || "";
    const lastmod = (modifiedValue.match(/\d{4}-\d{2}-\d{2}/) || [])[0]
      || schemaDate
      || previousLastmod.get(canonicalUrl.href)
      || today;
    sitemapEntries.push({ url: canonicalUrl.href, lastmod });
  }
}

searchEntries.sort((a, b) => a.url.localeCompare(b.url));
fs.writeFileSync(path.join(root, "search-index.json"), `${JSON.stringify(searchEntries)}\n`);

sitemapEntries.sort((a, b) => a.url.localeCompare(b.url));
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemapEntries.map(entry => `  <url>\n    <loc>${xmlEscape(entry.url)}</loc>\n    <lastmod>${entry.lastmod}</lastmod>\n  </url>`).join("\n")}\n</urlset>\n`;
fs.writeFileSync(sitemapPath, sitemap);
console.log(`Built search index for ${searchEntries.length} indexable pages and sitemap for ${sitemapEntries.length} canonical URLs (${htmlFiles.length} HTML pages scanned).`);
