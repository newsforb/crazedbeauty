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

walk(root);
htmlFiles.sort();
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

  searchEntries.push({
    title: visibleText(titleTag[1]),
    description: descriptionTag ? decodeHtml(attributes(descriptionTag).content || "") : "",
    content: visibleText(main || ""),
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
