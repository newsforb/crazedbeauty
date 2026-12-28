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

function visibleText(html) {
  return decodeHtml(html
    .replace(/<script\b[\s\S]*?<\/script>/gi, " ")
    .replace(/<style\b[\s\S]*?<\/style>/gi, " ")
    .replace(/<nav\b[\s\S]*?<\/nav>/gi, " ")
    .replace(/<section\b[^>]*class=["'][^"']*(?:affiliate-products|page-more-detail)[^"']*["'][\s\S]*?<\/section>/gi, " ")
    .replace(/<[^>]+>/g, " "))
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 1400);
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
  const main = `<main class="wrap"><header class="hero"><p class="eyebrow">Browse the whole site</p><h1>Site map</h1><p class="lede">Browse pages by language and section, or filter the list by title. The XML sitemap is available for search engines and automated tools.</p></header><section class="sitemap-toolbar" aria-label="Filter sitemap"><label for="sitemap-filter">Filter pages</label><input id="sitemap-filter" type="search" autocomplete="off" placeholder="Type a page title or topic"/><p id="sitemap-count" aria-live="polite">${htmlFiles.length - 1} pages listed.</p></section><div class="sitemap-groups">${groups}</div><p class="small"><a href="/sitemap.xml">Open the XML sitemap</a></p></main>`;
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
    const idPrefix = relative.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "");
    const entry = {
      category,
      content: inlineMainContent(main || "", idPrefix),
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
              if (page.isCreatorProfile) {
                return `<li data-mega-item><h4><a href="${escapeHtml(page.url)}">${escapeHtml(page.title)}</a></h4>${preview}<p class="small"><a href="${escapeHtml(page.url)}">Open creator profile</a></p></li>`;
              }
              return `<li data-mega-item><h4><a href="${escapeHtml(page.url)}">${escapeHtml(page.title)}</a></h4>${preview}<details class="mega-full-text"><summary>Read the full page here</summary><p class="small"><a href="${escapeHtml(page.url)}">Open the original page and its media</a></p><article>${page.content}</article></details></li>`;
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
    `<p id="mega-count" aria-live="polite">${htmlFiles.length - 1} pages listed.</p>`,
  );
  everythingHtml = everythingHtml.replace(
    /<p>The directory below is generated from the site's published HTML pages\.[\s\S]*?<\/p>/i,
    `<p>The directory below is generated from the site's published HTML pages. Expand a language, section and article to read the full text without leaving this page. Inline copies omit scripts and embedded third-party media; use each original page for its complete interactive experience.</p>`,
  );
  fs.writeFileSync(everythingPagePath, everythingHtml);
}

const searchEntries = [];
const sitemapEntries = [];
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
  const languageTag = html.match(/<html\b[^>]*>/i);
  const main = (html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i) || [null, ""])[1];

  const titleText = visibleText(titleTag[1]);
  const descriptionText = descriptionTag ? decodeHtml(attributes(descriptionTag).content || "") : "";
  const isCreatorProfile = relative.startsWith("creators/profiles/");
  searchEntries.push({
    title: titleText,
    description: descriptionText,
    content: isCreatorProfile ? `${titleText} ${descriptionText}` : visibleText(main || ""),
    url: canonicalTag ? new URL(attributes(canonicalTag).href).pathname : new URL(url).pathname,
    lang: languageTag ? attributes(languageTag[0]).lang || "en" : "en",
  });
  sitemapEntries.push(url);
}

searchEntries.sort((a, b) => a.url.localeCompare(b.url));
fs.writeFileSync(path.join(root, "search-index.json"), `${JSON.stringify(searchEntries)}\n`);

const lastmod = new Date().toISOString().slice(0, 10);
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemapEntries.sort().map(url => `  <url>\n    <loc>${url}</loc>\n    <lastmod>${lastmod}</lastmod>\n  </url>`).join("\n")}\n</urlset>\n`;
fs.writeFileSync(path.join(root, "sitemap.xml"), sitemap);
console.log(`Built search index and sitemap for ${htmlFiles.length} HTML pages.`);
