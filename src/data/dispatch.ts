import { type CollectionEntry, getCollection } from "astro:content";

export type DispatchEntry = CollectionEntry<"dispatch">;

export async function fetchDispatchEntries(): Promise<DispatchEntry[]> {
  return (await getCollection("dispatch")).sort(
    (a, b) => b.data.date.localeCompare(a.data.date) || (b.data.issueNumber ?? 0) - (a.data.issueNumber ?? 0),
  );
}

export function dispatchSlug(entry: DispatchEntry): string {
  return entry.id.replace(/\.md$/, "");
}

export function dispatchLabel(entry: DispatchEntry): string {
  if (entry.data.kind === "essay") return "Essay";
  return entry.data.issueNumber !== undefined
    ? `Issue ${String(entry.data.issueNumber).padStart(2, "0")}`
    : "Issue";
}

export function dispatchDescription(entry: DispatchEntry): string {
  return entry.data.description ?? entry.data.subtitle ?? entry.data.title;
}

export function formatDispatchDate(iso: string): string {
  return new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${iso}T00:00:00Z`));
}

const SECTION_DOMAINS = new Map<string, string>([
  ["in-this-issue", "inixiative"],
  ["building-blocks", "building-blocks"],
  ["agentic-tools", "agentic"],
  ["governance", "governance"],
]);

// Enhances Astro-rendered Dispatch HTML at build time: wraps tables in .table-wrap / .table
// and scopes canonical issue section headings (In this issue, Building blocks, Agentic tools,
// Governance) to their domain theme without shipping runtime JS.
export function dispatchHtml(entry: DispatchEntry): string {
  const raw = entry.rendered?.html ?? "";
  let html = raw.replace(
    /<table>([\s\S]*?)<\/table>/g,
    '<div class="table-wrap article-table-wrap"><table class="table">$1</table></div>',
  );
  if (entry.data.kind !== "issue") return html;

  const chunks = html.split(/(?=<h2\b)/);
  return chunks
    .map((chunk) => {
      const id = /^<h2\b[^>]*\bid="([^"]+)"/.exec(chunk)?.[1];
      const domain = id ? SECTION_DOMAINS.get(id) : undefined;
      return domain ? `<section class="dispatch-section" data-domain="${domain}">${chunk}</section>` : chunk;
    })
    .join("");
}
