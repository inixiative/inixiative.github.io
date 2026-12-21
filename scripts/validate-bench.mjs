// Validates public /bench/ data and pages so withheld rubrics, judge notes, and
// matching repository names can never enter the public inixiative.github.io repo.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";

const root = join(dirname(new URL(import.meta.url).pathname), "..");
const dataPath = join(root, "src", "data", "bench-results.json");
const rawData = readFileSync(dataPath, "utf8");
const data = JSON.parse(rawData);

const errors = [];

const TOP_KEYS = new Set(["results"]);
const RESULT_KEYS = new Set([
  "testNo",
  "difficulty",
  "model",
  "settings",
  "modelApproximation",
  "scorecard",
  "goldenOpinion",
]);
const SETTINGS_KEYS = new Set(["effort", "mode"]);
const SCORECARD_KEYS = new Set([
  "completion",
  "score",
  "max",
  "pctOfGolden",
  "cornerCasesMet",
  "violations",
  "goodIdeas",
  "tokens",
  "seconds",
  "loc",
  "goldenLoc",
]);
const CORNER_KEYS = new Set(["met", "total"]);

for (const key of Object.keys(data)) {
  if (!TOP_KEYS.has(key)) errors.push(`unexpected top-level key in bench-results.json: ${key}`);
}
if (!Array.isArray(data.results) || data.results.length === 0) {
  errors.push("bench-results.json must contain a non-empty results array");
}

for (const [index, row] of (data.results ?? []).entries()) {
  const prefix = `results[${index}]`;
  for (const key of Object.keys(row)) {
    if (!RESULT_KEYS.has(key)) errors.push(`${prefix}: unexpected key "${key}"`);
  }
  if (typeof row.testNo !== "number") errors.push(`${prefix}.testNo must be a number`);
  if (typeof row.model !== "string" || !row.model) errors.push(`${prefix}.model must be a non-empty string`);
  for (const key of Object.keys(row.settings ?? {})) {
    if (!SETTINGS_KEYS.has(key)) errors.push(`${prefix}.settings: unexpected key "${key}"`);
  }
  for (const key of Object.keys(row.scorecard ?? {})) {
    if (!SCORECARD_KEYS.has(key)) errors.push(`${prefix}.scorecard: unexpected key "${key}"`);
  }
  if (row.scorecard?.cornerCasesMet) {
    for (const key of Object.keys(row.scorecard.cornerCasesMet)) {
      if (!CORNER_KEYS.has(key)) errors.push(`${prefix}.scorecard.cornerCasesMet: unexpected key "${key}"`);
    }
  }
}

const blocklist = [
  [/\breviewFlags\b/g, "internal judge reviewFlags"],
  [/\bpriorScores\b/gi, "internal judge score reconciliation"],
  [/\b(?:ActionRule|createRebacCheck|actionRuleSchema|validateActionMap|actionToPrismaPlan|permix)\b/g, "withheld target symbol"],
  [/\b(?:authorizer|rebac|core|errors)\.ts\b/gi, "withheld candidate filename"],
  [/\b(?:json-rules|@inixiative\/permissions|@inixiative\/transitions)\b/gi, "withheld target repository"],
  [/\/Users\/[A-Za-z0-9._-]+/g, "absolute host path"],
];

for (const rel of [
  "src/data/bench-results.json",
  "src/data/bench-system-prompt.md",
  "src/pages/bench/index.astro",
  "src/pages/bench/about.astro",
  "src/pages/bench/prompt.astro",
]) {
  const content = readFileSync(join(root, rel), "utf8");
  for (const [re, reason] of blocklist) {
    const matches = content.match(re);
    if (matches) {
      errors.push(`${rel}: blocked content (${reason}): ${[...new Set(matches)].slice(0, 4).join(", ")}`);
    }
  }
}

if (errors.length > 0) {
  console.error("validate-bench FAILED:\n" + errors.map((e) => `  - ${e}`).join("\n"));
  process.exit(1);
}
console.log(`validate-bench: OK (${data.results.length} public runs; closed schema & withheld-rubric blocklist clean)`);
