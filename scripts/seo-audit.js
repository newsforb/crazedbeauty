const fs = require('fs');
const path = require('path');
const { URL } = require('url');

const root = path.resolve(__dirname, '..');
const siteUrl = 'https://crazedbeauty.com';
const files = [];

function walk(directory) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    if (entry.name === '.git' || entry.name === 'node_modules') continue;
    const full = path.join(directory, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (entry.isFile() && entry.name.endsWith('.html')) files.push(full);
  }
}

function attrs(tag) {
  const result = {};
  for (const match of tag.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) {
    result[match[1].toLowerCase()] = match[2] ?? match[3];
  }
  return result;
}

function tags(html, tagName) {
  return [...html.matchAll(new RegExp(`<${tagName}\\b[^>]*>`, 'gi'))].map(match => match[0]);
}

function canonicalPath(html) {
  const canonical = tags(html, 'link').map(attrs).find(item => (item.rel || '').toLowerCase() === 'canonical');
  return canonical?.href ? new URL(canonical.href, siteUrl).pathname : '';
}

function resolveLocal(pathname) {
  let decoded;
  try { decoded = decodeURIComponent(pathname); } catch { decoded = pathname; }
  const clean = decoded.replace(/^\/+/, '');
  const candidates = [];
  if (!clean) candidates.push(path.join(root, 'index.html'));
  else {
    candidates.push(path.join(root, clean));
    if (clean.endsWith('/')) candidates.push(path.join(root, clean, 'index.html'));
    else {
      candidates.push(path.join(root, clean, 'index.html'));
      candidates.push(path.join(root, `${clean}.html`));
    }
  }
  return candidates.find(candidate => candidate.startsWith(root + path.sep) || candidate === path.join(root, 'index.html'))
    && candidates.find(candidate => fs.existsSync(candidate) && (candidate.startsWith(root + path.sep) || candidate === path.join(root, 'index.html')));
}

walk(root);
files.sort();
const records = [];
const issues = [];
const titles = new Map();
const canonicalOwners = new Map();
const routeToFile = new Map();
let noindexCount = 0;
let jsonLdCount = 0;
let imageCount = 0;
let pictureCount = 0;
let hreflangCount = 0;

for (const file of files) {
  const html = fs.readFileSync(file, 'utf8');
  const relative = path.relative(root, file).split(path.sep).join('/');
  const titleMatch = html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i);
  const description = tags(html, 'meta').map(attrs).find(item => (item.name || '').toLowerCase() === 'description')?.content || '';
  const canonical = canonicalPath(html);
  const h1Count = (html.match(/<h1\b/gi) || []).length;
  const htmlTag = html.match(/<html\b[^>]*>/i)?.[0] || '';
  const lang = attrs(htmlTag).lang || '';
  const robots = tags(html, 'meta').map(attrs).find(item => (item.name || '').toLowerCase() === 'robots')?.content || '';
  const noindex = /\bnoindex\b/i.test(robots);
  if (noindex) noindexCount += 1;

  if (!titleMatch) issues.push(`Missing title: ${relative}`);
  if (!description) issues.push(`Missing meta description: ${relative}`);
  if (!canonical) issues.push(`Missing canonical: ${relative}`);
  if (h1Count === 0) issues.push(`Missing H1: ${relative}`);
  if (h1Count > 1) issues.push(`Multiple H1s (${h1Count}): ${relative}`);
  if (!lang) issues.push(`Missing html lang: ${relative}`);

  const title = titleMatch ? titleMatch[1].replace(/<[^>]+>/g, '').trim() : '';
  if (title) {
    if (titles.has(title)) issues.push(`Duplicate title: ${title} (${relative}; ${titles.get(title)})`);
    else titles.set(title, relative);
  }
  if (canonical) {
    if (canonicalOwners.has(canonical)) issues.push(`Duplicate canonical route ${canonical}: ${relative} and ${canonicalOwners.get(canonical)}`);
    else canonicalOwners.set(canonical, relative);
    routeToFile.set(canonical, file);
  }

  const jsonLdBlocks = [...html.matchAll(/<script\b(?=[^>]*type=["']application\/ld\+json["'])[^>]*>([\s\S]*?)<\/script>/gi)];
  for (const block of jsonLdBlocks) {
    jsonLdCount += 1;
    try { JSON.parse(block[1]); }
    catch (error) { issues.push(`Invalid JSON-LD in ${relative}: ${error.message}`); }
  }

  const alternates = tags(html, 'link').map(attrs).filter(item => (item.rel || '').toLowerCase().split(/\s+/).includes('alternate') && item.hreflang && item.href);
  hreflangCount += alternates.length;
  const ownPath = canonical;
  records.push({ file, relative, ownPath, alternates, noindex });

  for (const imgTag of tags(html, 'img')) {
    imageCount += 1;
    const image = attrs(imgTag);
    if (!Object.prototype.hasOwnProperty.call(image, 'alt')) issues.push(`Image missing alt: ${relative} (${image.src || 'no src'})`);
    if (!image.width || !image.height) issues.push(`Image missing intrinsic dimensions: ${relative} (${image.src || 'no src'})`);
    if (image.src && image.src.startsWith('/')) {
      const sourcePath = image.src.split(/[?#]/)[0];
      if (!fs.existsSync(path.join(root, sourcePath.replace(/^\//, '')))) issues.push(`Missing image source: ${relative} (${image.src})`);
    }
  }
  pictureCount += (html.match(/<picture\b/gi) || []).length;

  for (const linkTag of tags(html, 'a')) {
    const link = attrs(linkTag).href;
    if (!link || link.startsWith('#') || /^(?:mailto:|tel:|javascript:|data:)/i.test(link)) continue;
    let parsed;
    try { parsed = new URL(link, siteUrl); } catch { issues.push(`Invalid link URL: ${relative} (${link})`); continue; }
    if (parsed.origin !== siteUrl) continue;
    const target = resolveLocal(parsed.pathname);
    if (!target) issues.push(`Broken internal link: ${relative} (${link})`);
  }
}

// Validate all language alternates exist and point back to their source route.
let alternateBroken = 0;
let alternateNonreciprocal = 0;
for (const record of records) {
  if (!record.ownPath) continue;
  for (const alternate of record.alternates) {
    const targetPath = new URL(alternate.href, siteUrl).pathname;
    const targetFile = routeToFile.get(targetPath);
    if (!targetFile) {
      alternateBroken += 1;
      issues.push(`Broken hreflang target: ${record.relative} (${alternate.hreflang} -> ${targetPath})`);
      continue;
    }
    const targetRecord = records.find(item => item.file === targetFile);
    const pointsBack = targetRecord?.alternates.some(item => new URL(item.href, siteUrl).pathname === record.ownPath);
    if (!pointsBack) {
      alternateNonreciprocal += 1;
      issues.push(`Non-reciprocal hreflang: ${record.relative} -> ${targetPath}`);
    }
  }
}

const sitemapPath = path.join(root, 'sitemap.xml');
const sitemap = fs.readFileSync(sitemapPath, 'utf8');
const sitemapUrls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1].replace(/&amp;/g, '&'));
const sitemapSet = new Set(sitemapUrls);
for (const record of records) {
  if (!record.ownPath) continue;
  const absolute = `${siteUrl}${record.ownPath}`;
  if (record.noindex && sitemapSet.has(absolute)) issues.push(`Noindex URL present in sitemap: ${absolute}`);
  if (!record.noindex && !sitemapSet.has(absolute)) issues.push(`Indexable canonical missing from sitemap: ${absolute}`);
}
for (const url of sitemapUrls) {
  const pathname = new URL(url).pathname;
  if (!routeToFile.has(pathname)) issues.push(`Sitemap URL has no matching canonical page: ${url}`);
}

console.log(`HTML pages scanned: ${files.length}`);
console.log(`Canonical routes: ${routeToFile.size}`);
console.log(`Noindex pages: ${noindexCount}`);
console.log(`XML sitemap URLs: ${sitemapUrls.length}`);
console.log(`JSON-LD blocks parsed: ${jsonLdCount}`);
console.log(`Hreflang alternates checked: ${hreflangCount} (broken: ${alternateBroken}; non-reciprocal: ${alternateNonreciprocal})`);
console.log(`Images checked: ${imageCount} (inside picture elements: ${pictureCount})`);
console.log(`Unique title tags: ${titles.size}`);
console.log(`Issues: ${issues.length}`);
if (issues.length) {
  for (const issue of issues.slice(0, 200)) console.error(`- ${issue}`);
  if (issues.length > 200) console.error(`... ${issues.length - 200} additional issues omitted`);
  process.exitCode = 1;
}
