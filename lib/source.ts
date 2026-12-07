import { META_URL, QUERY, QUERY_URL, profileGroups } from "./wages.ts";
import type { RawGroup, Snapshot } from "./wages.ts";

async function sourceJson(url: string): Promise<unknown> {
  const response = await fetch(url, { method: "GET", cache: "no-store", signal: AbortSignal.timeout(20000), headers: { Accept: "application/json" } });
  if (!response.ok) throw new Error(`Seattle Open Data returned HTTP ${response.status}.`);
  return response.json();
}
function queryPage(query: string, pageNumber: number, pageSize: number) {
  const url = new URL(QUERY_URL);
  // An explicit limit avoids SODA2's default truncation. The grouped query has
  // a total order, so offsets traverse the same result set deterministically.
  url.searchParams.set("$query", `${query} LIMIT ${pageSize} OFFSET ${(pageNumber - 1) * pageSize}`);
  return sourceJson(url.toString());
}
type Metadata = {
  rowsUpdatedAt?: number;
  columns?: { fieldName: string; dataTypeName: string }[];
  metadata?: { custom_fields?: { "Refresh Frequency"?: { Frequency?: unknown } } };
};
async function metadata() {
  const result = await sourceJson(META_URL) as Metadata;
  if (!Array.isArray(result.columns)) throw new Error("Seattle source metadata is unavailable.");
  if (typeof result.rowsUpdatedAt !== "number" || !Number.isFinite(result.rowsUpdatedAt) || result.rowsUpdatedAt <= 0) throw new Error("The source update timestamp is unavailable; a consistent snapshot could not be verified.");
  const required = ["department", "job_title", "hourly_rate"];
  if (!required.every(field => result.columns!.some(column => column.fieldName === field))) throw new Error("The source schema has changed. The dashboard needs an update.");
  return result;
}

export async function fetchSnapshot(): Promise<Snapshot> {
  // Check the update marker before and after pagination to avoid mixed snapshots.
  for (let attempt = 0; attempt < 2; attempt++) {
    const before = await metadata();
    const raw: RawGroup[] = [];
    const pageSize = 50000;
    for (let pageNumber = 1; ; pageNumber++) {
      if (pageNumber > 20) throw new Error("The dataset exceeds the dashboard’s supported size; no partial result was shown.");
      const page = await queryPage(QUERY, pageNumber, pageSize);
      if (!Array.isArray(page)) throw new Error("Unexpected Seattle API response; no partial result was shown.");
      raw.push(...page);
      if (page.length < pageSize) break;
    }
    const totals = await queryPage("SELECT count(*) AS total", 1, 1);
    const after = await metadata();
    if (before.rowsUpdatedAt !== after.rowsUpdatedAt) continue;
    const profiled = profileGroups(raw);
    const sourceCount = Array.isArray(totals) ? Number(totals[0]?.total) : NaN;
    if (!Number.isSafeInteger(sourceCount) || sourceCount !== profiled.profile.sourceRows) throw new Error("The fetched record total did not match the source. Please refresh; no partial result was shown.");
    if (!profiled.summary.count) throw new Error("The source contains no valid positive hourly rates.");
    const frequency = after.metadata?.custom_fields?.["Refresh Frequency"]?.Frequency;
    return {
      ...profiled,
      sourceUpdatedAt: typeof after.rowsUpdatedAt === "number" ? new Date(after.rowsUpdatedAt * 1000).toISOString() : null,
      retrievedAt: new Date().toISOString(),
      sourceFrequency: typeof frequency === "string" && frequency.trim() ? frequency.trim() : null,
      // Only schema names/types are retained. Metadata's cached personal values are discarded.
      fields: after.columns!.filter(c => !c.fieldName.startsWith(":"))
        .map(c => ({ name: c.fieldName, type: c.dataTypeName, included: ["department", "job_title", "hourly_rate"].includes(c.fieldName) })),
    };
  }
  throw new Error("The city updated the dataset during this request. Please refresh for a consistent snapshot.");
}
