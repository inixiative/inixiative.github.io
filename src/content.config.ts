import { existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");

const resolveReflectionsDir = (): string => {
  const candidates = [
    process.env.WHITEPAPER_REFLECTIONS_DIR,
    resolve(repoRoot, "_whitepaper/reflections"),
    resolve(repoRoot, "../whitepaper/reflections"),
    resolve(repoRoot, "../../../whitepaper/reflections"),
  ].filter((candidate): candidate is string => Boolean(candidate));

  const found = candidates.find((candidate) => existsSync(candidate));
  if (!found) {
    throw new Error(
      `reflections: could not locate whitepaper/reflections. Checked: ${candidates.join(", ")}. Set WHITEPAPER_REFLECTIONS_DIR or check out inixiative/whitepaper into _whitepaper.`,
    );
  }
  return found;
};

const referenceSchema = z.object({
  title: z.string(),
  kind: z
    .enum(["episode", "video", "book", "paper", "tool", "proposal", "article"])
    .default("episode"),
  url: z.string().url().optional(),
  note: z.string().optional(),
});

const reflections = defineCollection({
  loader: glob({
    pattern: ["**/*.md", "!README.md"],
    base: resolveReflectionsDir(),
  }),
  schema: z.object({
    title: z.string(),
    show: z.string(),
    speakers: z.array(z.string()).default([]),
    youtubeId: z.string().optional(),
    sourceUrl: z.string().url().optional(),
    duration: z.string().optional(),
    date: z.string(),
    summary: z.string(),
    delta: z.string(),
    whitepaperSections: z.array(z.string()).default([]),
    whitepaperCommit: z.string().optional(),
    references: z.array(referenceSchema).default([]),
  }),
});

const isValidIsoCalendarDate = (value: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
};

const isValidSubstackPostUrl = (value: string) => {
  try {
    const url = new URL(value);
    return (
      url.protocol === "https:" &&
      url.hostname === "inixiative.substack.com" &&
      !url.port &&
      !url.username &&
      !url.password &&
      !url.search &&
      /^\/[ps]\/[a-z0-9-]+\/?$/.test(url.pathname)
    );
  } catch {
    return false;
  }
};

const isValidHttpsUrl = (value: string) => {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.port && !url.username && !url.password && !url.search;
  } catch {
    return false;
  }
};

const dispatch = defineCollection({
  loader: glob({
    pattern: ["**/*.md", "!README.md"],
    base: resolve(repoRoot, "src/content/dispatch"),
  }),
  schema: z.object({
    title: z.string(),
    titleUrl: z
      .string()
      .refine(isValidHttpsUrl, "Expected a clean https:// URL for titleUrl")
      .optional(),
    subtitle: z.string().optional(),
    date: z.string().refine(isValidIsoCalendarDate, "Expected a valid YYYY-MM-DD calendar date"),
    issueNumber: z.number().int().positive().optional(),
    kind: z.enum(["issue", "essay"]).default("issue"),
    leadDomain: z.enum(["inixiative", "agentic", "building-blocks", "governance"]).default("inixiative"),
    description: z.string().optional(),
    substackUrl: z
      .string()
      .refine(isValidSubstackPostUrl, "Expected an https://inixiative.substack.com/p/<slug> URL")
      .optional(),
  }),
});

export const collections = { reflections, dispatch };
