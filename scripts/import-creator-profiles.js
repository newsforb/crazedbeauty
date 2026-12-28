const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const dataPath = path.join(root, "creators", "creators.json");
const inputPath = process.argv[2];

function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (char === '"') quoted = false;
      else field += char;
    } else if (char === '"') quoted = true;
    else if (char === ",") { row.push(field); field = ""; }
    else if (char === "\n") { row.push(field.replace(/\r$/, "")); if (row.some(value => value.trim())) rows.push(row); row = []; field = ""; }
    else field += char;
  }
  if (quoted) throw new Error("CSV contains an unterminated quoted field");
  if (field.length || row.length) { row.push(field.replace(/\r$/, "")); if (row.some(value => value.trim())) rows.push(row); }
  if (!rows.length) throw new Error("CSV is empty");
  const headers = rows.shift().map(header => header.trim());
  return rows.map(values => Object.fromEntries(headers.map((header, index) => [header, (values[index] || "").trim()])));
}

function slugFromUrl(rawUrl) {
  const parsed = new URL(rawUrl);
  const handle = (parsed.pathname.split("/").filter(Boolean).at(-1) || "").replace(/^@/, "");
  return handle.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

if (!inputPath) {
  console.error("Usage: node scripts/import-creator-profiles.js path/to/profiles.csv");
  process.exit(2);
}
const resolvedInput = path.resolve(process.cwd(), inputPath);
if (!fs.existsSync(resolvedInput)) throw new Error(`Input file not found: ${resolvedInput}`);
const incoming = parseCsv(fs.readFileSync(resolvedInput, "utf8"));
const requiredColumns = ["name", "focus", "profileUrl"];
const headers = new Set(Object.keys(incoming[0] || {}));
for (const column of requiredColumns) if (!headers.has(column)) throw new Error(`CSV is missing required column: ${column}`);

const existing = JSON.parse(fs.readFileSync(dataPath, "utf8"));
const seenUrls = new Set(existing.map(record => new URL(record.profileUrl).toString().replace(/\/$/, "").toLowerCase()));
const seenSlugs = new Set(existing.map(record => record.slug));
const newRecords = [];
const skipped = [];
const errors = [];

incoming.forEach((row, index) => {
  try {
    if (!row.name || !row.focus || !row.profileUrl) throw new Error("name, focus and profileUrl are required");
    const url = new URL(row.profileUrl);
    const allowed = new Set(["instagram.com", "www.instagram.com", "tiktok.com", "www.tiktok.com", "youtube.com", "www.youtube.com"]);
    if (url.protocol !== "https:" || !allowed.has(url.hostname.toLowerCase())) throw new Error("profileUrl must be a public HTTPS Instagram, TikTok or YouTube channel");
    if (row.sourceUrl && !["http:", "https:"].includes(new URL(row.sourceUrl).protocol)) throw new Error("sourceUrl must use HTTP or HTTPS");
    const profileUrl = url.toString();
    const canonical = profileUrl.replace(/\/$/, "").toLowerCase();
    const slug = slugFromUrl(profileUrl);
    if (!slug) throw new Error("could not derive a profile slug from profileUrl");
    if (seenUrls.has(canonical) || seenSlugs.has(slug)) { skipped.push(row.profileUrl); return; }
    const record = {
      name: row.name,
      focus: row.focus,
      category: row.category || row.focus,
      platform: url.hostname.toLowerCase().includes("instagram") ? "Instagram" : url.hostname.toLowerCase().includes("tiktok") ? "TikTok" : "YouTube",
      profileUrl,
      slug,
      summary: row.summary || "",
      sourceUrl: row.sourceUrl || "",
      sourceLabel: row.sourceLabel || "",
    };
    newRecords.push(record);
    seenUrls.add(canonical);
    seenSlugs.add(slug);
  } catch (error) {
    errors.push(`CSV row ${index + 2}: ${error.message}`);
  }
});

if (errors.length) {
  console.error(errors.join("\n"));
  throw new Error(`${errors.length} invalid CSV row(s); no data was imported`);
}
existing.push(...newRecords);
fs.writeFileSync(dataPath, `${JSON.stringify(existing, null, 2)}\n`);
console.log(`Imported ${newRecords.length} new creator profiles. Skipped ${skipped.length} duplicates. Total: ${existing.length}.`);
console.log("Next run: node scripts/build-creator-profiles.js && node scripts/build-static-indexes.js");
