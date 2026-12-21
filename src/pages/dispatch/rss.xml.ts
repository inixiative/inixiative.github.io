import type { APIRoute } from "astro";
import { dispatchDescription, dispatchSlug, fetchDispatchEntries } from "../../data/dispatch";

const escapeXml = (text: string) =>
  text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");

export const GET: APIRoute = async ({ site }) => {
  const origin = (site ?? new URL("https://www.inixiative.com")).toString().replace(/\/$/, "");
  const entries = await fetchDispatchEntries();

  const items = entries
    .map((entry) => {
      const link = `${origin}/dispatch/${dispatchSlug(entry)}/`;
      const pubDate = new Date(`${entry.data.date}T12:00:00Z`).toUTCString();
      return [
        "    <item>",
        `      <title>${escapeXml(entry.data.title)}</title>`,
        `      <link>${escapeXml(link)}</link>`,
        `      <guid isPermaLink="true">${escapeXml(link)}</guid>`,
        `      <pubDate>${escapeXml(pubDate)}</pubDate>`,
        `      <description>${escapeXml(dispatchDescription(entry))}</description>`,
        "    </item>",
      ].join("\n");
    })
    .join("\n");

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    "  <channel>",
    "    <title>The Inixiative Dispatch</title>",
    `    <link>${escapeXml(`${origin}/dispatch/`)}</link>`,
    `    <atom:link href="${escapeXml(`${origin}/dispatch/rss.xml`)}" rel="self" type="application/rss+xml" />`,
    "    <description>Weekly issues and standalone essays from Inixiative across Building blocks, Agentic tools, and Governance.</description>",
    "    <language>en-us</language>",
    items,
    "  </channel>",
    "</rss>",
    "",
  ].join("\n");

  return new Response(xml, {
    headers: { "Content-Type": "application/rss+xml; charset=utf-8" },
  });
};
