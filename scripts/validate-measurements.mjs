// Validates public /measurements/ data and page against the buyer-facing IP split:
//  - closed top-level schema for src/data/measurements.json
//  - deleted internal subpages (chorus.astro, oracle.astro) must stay absent
//  - hard IP & privacy blocklist enforced across both measurements.json and measurements/index.astro
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";

const root = join(dirname(new URL(import.meta.url).pathname), "..");
const dataPath = join(root, "src", "data", "measurements.json");
const pagePath = join(root, "src", "pages", "measurements", "index.astro");

const rawData = readFileSync(dataPath, "utf8");
const rawPage = readFileSync(pagePath, "utf8");
const data = JSON.parse(rawData);

const errors = [];

// 1. Deleted internal subpages must not reappear
for (const retired of ["chorus.astro", "oracle.astro"]) {
  if (existsSync(join(root, "src", "pages", "measurements", retired))) {
    errors.push(`retired internal subpage exists: src/pages/measurements/${retired}`);
  }
}

// 2. Closed top-level schema check
const EXPECTED_TOP_KEYS = new Set([
  "schemaVersion",
  "updatedAt",
  "headlineStats",
  "budgetBySize",
  "offlineImprovement",
  "latency",
  "accuracy",
  "progressTimeline",
  "providers",
]);

for (const key of Object.keys(data)) {
  if (!EXPECTED_TOP_KEYS.has(key)) errors.push(`unexpected top-level key: ${key}`);
}
for (const key of EXPECTED_TOP_KEYS) {
  if (!(key in data)) errors.push(`missing top-level key: ${key}`);
}
if (data.schemaVersion !== "measurements/2") {
  errors.push(`unexpected schemaVersion: ${data.schemaVersion}`);
}
if (!/^\d{4}-\d{2}-\d{2}$/.test(data.updatedAt ?? "")) {
  errors.push(`invalid updatedAt date: ${data.updatedAt}`);
}

// 3. Structural assertions
if (!Array.isArray(data.headlineStats) || data.headlineStats.length !== 4) {
  errors.push(`headlineStats must have 4 entries (got ${data.headlineStats?.length})`);
}
const expectedSizes = ["Small", "Medium", "Large"];
const actualSizes = (data.budgetBySize ?? []).map((b) => b.size);
if (JSON.stringify(actualSizes) !== JSON.stringify(expectedSizes)) {
  errors.push(`budgetBySize must match [${expectedSizes.join(", ")}] (got [${actualSizes.join(", ")}])`);
}
for (const b of data.budgetBySize ?? []) {
  for (const field of ["liveFiveHourPctPerDevHour", "onboardingFiveHourPct", "onboardingApiEqUsd", "onboardingMinutes"]) {
    if (typeof b[field] !== "number" || b[field] <= 0) {
      errors.push(`budgetBySize.${b.size}.${field} must be a positive number`);
    }
  }
}
if (typeof data.accuracy?.caughtPct !== "number" || typeof data.accuracy?.falseAlarmPct !== "number") {
  errors.push("accuracy.caughtPct and accuracy.falseAlarmPct must be numbers");
}
if (!Array.isArray(data.progressTimeline) || data.progressTimeline.length < 2) {
  errors.push("progressTimeline must have at least 2 entries");
}
const VALID_PROVIDER_STATUSES = new Set(["benchmarked", "updating"]);
if (!Array.isArray(data.providers) || data.providers.length !== 3) {
  errors.push(`providers must have 3 entries (got ${data.providers?.length})`);
}
for (const p of data.providers ?? []) {
  if (!VALID_PROVIDER_STATUSES.has(p.status)) {
    errors.push(`providers.${p.id}: invalid status "${p.status}"`);
  }
}

// 4. Hard IP, secret-sauce, privacy, and style blocklist (applies to BOTH JSON and Astro page)
const blocklist = [
  [/\bchorus\b/gi, "internal product name (Chorus)"],
  [/\bL[12]\b/g, "internal stage architecture (L1/L2)"],
  [/\bstage\s*[12]\b/gi, "internal stage architecture (Stage 1/2)"],
  [/\bregions?\b/gi, "internal region mechanics"],
  [/\b(?:cacheRead|cacheWrite|cache\s+cliff|25\.5k|20k\/topic|bundleEstTokens|prefix\s+cache)\b/gi, "internal cache/region mechanics"],
  [/\b(?:prospector|scribe|automaton|subject|judge|warden|wardens|meta\s+pass)\b/gi, "internal Oracle role name"],
  [/\b(?:haiku|sonnet|opus|fable|hydrogen|carbon|neon|argon|luna|terra|sol|astra)\b/gi, "internal 4-tier model name"],
  [/\b(?:effort=low|2\.7x|thinking\s+token)\b/gi, "internal model quirk"],
  [/\b(?:pre-routing|bare\s+pointers?|charter|what\s+didn'?t\s+work)\b/gi, "internal R&D graveyard reference"],
  [/\bplan\s+vs\.?\s+execute\b/gi, "internal experiment detail"],
  [/\b57%\b/g, "WIP commit-title recall figure"],
  [
    /\b(?:inixiative\/(?:template|kingdom|foundry|oracle|archive|transitions|permissions)|template|kingdom|foundry|archive|transitions|permissions|zealot|userevidence)\b/gi,
    "internal repo or customer name",
  ],
  [/—|&mdash;|&#8212;/g, "em dash"],
  [/\/Users\/[A-Za-z0-9._-]+/g, "absolute host path"],
  [/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, "email address"],
];

for (const [label, content] of [
  ["src/data/measurements.json", rawData],
  ["src/pages/measurements/index.astro", rawPage],
]) {
  for (const [re, reason] of blocklist) {
    const matches = content.match(re);
    if (matches) {
      errors.push(`${label}: blocked term (${reason}): ${[...new Set(matches)].slice(0, 4).join(", ")}`);
    }
  }
}

if (errors.length > 0) {
  console.error("validate-measurements FAILED:\n" + errors.map((e) => `  - ${e}`).join("\n"));
  process.exit(1);
}
console.log(
  `validate-measurements: OK (${data.headlineStats.length} headline stats, ${data.budgetBySize.length} size buckets, ${data.progressTimeline.length} timeline entries, ${data.providers.length} providers; IP blocklist clean)`,
);
