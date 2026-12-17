// Validates src/data/measurements.json against the strict public measurements contract:
//  - closed top-level keys (no ad-hoc fields)
//  - strict status & model ID enums (prevents typos like invalid model names)
//  - zero private path / email / prompt-leak patterns
//  - every non-null findingId resolves in ../oracle/docs/findings/ when the sibling checkout exists
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";

const root = join(dirname(new URL(import.meta.url).pathname), "..");
const dataPath = join(root, "src", "data", "measurements.json");
const raw = readFileSync(dataPath, "utf8");
const data = JSON.parse(raw);

const errors = [];
const VALID_STATUSES = new Set(["measured", "preliminary", "negative", "unmeasured"]);
const VALID_MODELS = new Set([
  "claude-haiku-5-5",
  "claude-sonnet-5-5",
  "claude-opus-5-5",
  "claude-fable-5-2",
  "gemini-3.8-flash",
  "gemini-4-argon",
  "gemini-4-hydrogen",
  "gemini-4-carbon",
  "gemini-4-neon",
  "gemini-4-neon-medium",
  "gpt-6-luna",
  "gpt-6.1-terra",
  "gpt-6.2-sol",
  "gpt-6.2-astra",
  "gpt-6.3-astra",
]);
const EXPECTED_TOP_KEYS = new Set([
  "schemaVersion",
  "updatedAt",
  "oracleCommit",
  "referenceRepo",
  "modelTiers",
  "repoSizeBuckets",
  "chorusChangelog",
  "oracleChangelog",
  "chorus4TierBench",
  "oracleStagesBench",
  "claims",
  "repoScale",
  "analyticalModelCheck",
  "stage1And2Probes",
  "whatDidntWork",
  "initialSetupCost",
  "fixtureHarvest",
  "neonF1Summary",
  "automatonRuns",
  "notYetMeasuredModels",
  "judgeCalibration",
  "methodology",
]);

for (const key of Object.keys(data)) {
  if (!EXPECTED_TOP_KEYS.has(key)) errors.push(`unexpected top-level key: ${key}`);
}
for (const key of EXPECTED_TOP_KEYS) {
  if (!(key in data)) errors.push(`missing top-level key: ${key}`);
}
if (data.schemaVersion !== "measurements/1") {
  errors.push(`unexpected schemaVersion: ${data.schemaVersion}`);
}

// Privacy leak guard: reject absolute user paths, email addresses, or private customer repo names.
const leakPatterns = [
  [/\/Users\/[A-Za-z0-9._-]+/g, "absolute host path"],
  [/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, "email address"],
  [/\bzealot\b/gi, "private customer repo name"],
  [/\buserevidence\b/gi, "private customer org name"],
];
for (const [re, label] of leakPatterns) {
  const m = raw.match(re);
  if (m) errors.push(`privacy guard hit (${label}): ${m.slice(0, 3).join(", ")}`);
}

const oracleFindingsDir = join(root, "..", "oracle", "docs", "findings");
const checkFindingId = (id, where) => {
  if (id === null) return;
  if (typeof id !== "string" || !/^\d{4}-\d{2}-\d{2}-[a-z0-9-]+$/.test(id)) {
    errors.push(`${where}: invalid findingId format "${id}"`);
    return;
  }
  if (existsSync(oracleFindingsDir)) {
    const file = join(oracleFindingsDir, `${id}.json`);
    if (!existsSync(file)) errors.push(`${where}: findingId "${id}" missing in oracle/docs/findings/`);
  }
};
const checkModel = (model, where) => {
  if (!VALID_MODELS.has(model)) errors.push(`${where}: unknown model id "${model}"`);
};
const checkStatus = (status, where) => {
  if (!VALID_STATUSES.has(status)) errors.push(`${where}: invalid status "${status}"`);
};

for (const c of data.claims ?? []) {
  checkStatus(c.status, `claims.${c.id}`);
  checkFindingId(c.findingId, `claims.${c.id}`);
}
for (const n of data.whatDidntWork ?? []) {
  checkStatus(n.status, `whatDidntWork.${n.id}`);
  checkFindingId(n.findingId, `whatDidntWork.${n.id}`);
}
for (const p of data.initialSetupCost ?? []) {
  checkStatus(p.status, `initialSetupCost.${p.phase}`);
}
if (data.stage1And2Probes?.devBaseline) {
  const b = data.stage1And2Probes.devBaseline;
  checkFindingId(b.findingId, "stage1And2Probes.devBaseline");
  checkModel(b.stage1Model, "stage1And2Probes.devBaseline.stage1Model");
  checkModel(b.stage2Model, "stage1And2Probes.devBaseline.stage2Model");
}
for (const r of data.stage1And2Probes?.crossProviderSanity?.stage1 ?? []) {
  checkModel(r.model, "stage1And2Probes.crossProviderSanity.stage1");
}
for (const r of data.stage1And2Probes?.crossProviderSanity?.stage2 ?? []) {
  checkModel(r.model, "stage1And2Probes.crossProviderSanity.stage2");
}
for (const r of data.automatonRuns ?? []) {
  checkModel(r.model, `automatonRuns.${r.runId}`);
  checkFindingId(r.findingId, `automatonRuns.${r.runId}`);
  if (!["plan", "execute"].includes(r.runType)) {
    errors.push(`automatonRuns.${r.runId}: invalid runType "${r.runType}"`);
  }
  if (!["instruction", "question"].includes(r.covariates?.promptForm)) {
    errors.push(`automatonRuns.${r.runId}: invalid promptForm "${r.covariates?.promptForm}"`);
  }
}
for (const m of data.notYetMeasuredModels ?? []) {
  checkModel(m.model, "notYetMeasuredModels");
  checkStatus(m.status, `notYetMeasuredModels.${m.model}`);
}
if (data.judgeCalibration) {
  checkFindingId(data.judgeCalibration.findingId, "judgeCalibration");
  for (const m of data.judgeCalibration.crossFamilyModels ?? []) {
    checkModel(m, "judgeCalibration.crossFamilyModels");
  }
}
for (const entry of data.chorusChangelog ?? []) {
  checkFindingId(entry.findingId, `chorusChangelog.${entry.date}`);
}
for (const entry of data.oracleChangelog ?? []) {
  checkFindingId(entry.findingId, `oracleChangelog.${entry.date}`);
}
if (data.chorus4TierBench) {
  checkFindingId(data.chorus4TierBench.findingId, "chorus4TierBench");
  for (const r of data.chorus4TierBench.l1 ?? []) checkModel(r.model, "chorus4TierBench.l1");
  for (const r of data.chorus4TierBench.l2 ?? []) checkModel(r.model, "chorus4TierBench.l2");
}
if (data.oracleStagesBench) {
  checkFindingId(data.oracleStagesBench.findingId, "oracleStagesBench");
  for (const r of data.oracleStagesBench.subjectPerQuestion ?? []) checkModel(r.model, "oracleStagesBench.subjectPerQuestion");
  for (const r of data.oracleStagesBench.initialDocsAndRegionsPerBatch ?? []) checkModel(r.model, "oracleStagesBench.initialDocsAndRegionsPerBatch");
  for (const r of data.oracleStagesBench.prospectorPerFixture ?? []) checkModel(r.model, "oracleStagesBench.prospectorPerFixture");
  for (const r of data.oracleStagesBench.scribeMetaPass ?? []) checkModel(r.model, "oracleStagesBench.scribeMetaPass");
}
for (const tier of data.modelTiers ?? []) {
  checkModel(tier.anthropic?.model, `modelTiers.${tier.tier}.anthropic`);
  checkModel(tier.google?.model, `modelTiers.${tier.tier}.google`);
  checkModel(tier.openai?.model, `modelTiers.${tier.tier}.openai`);
}

if (errors.length > 0) {
  console.error("validate-measurements FAILED:\n" + errors.map((e) => `  - ${e}`).join("\n"));
  process.exit(1);
}
console.log(
  `validate-measurements: OK (${data.claims.length} claims, ${data.repoScale.length} repos, ${data.automatonRuns.length} automaton runs, ${data.notYetMeasuredModels.length} unmeasured models)`,
);
