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

export const collections = { reflections };
