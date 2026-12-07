import { mkdir, writeFile } from "node:fs/promises";
import { fetchSnapshot } from "../lib/source.ts";
import { groupSummaries, headline } from "../lib/wages.ts";

const data = await fetchSnapshot();
const report = {
  dataset: "2khk-5ukd", sourceUpdatedAt: data.sourceUpdatedAt, retrievedAt: data.retrievedAt, sourceFrequency: data.sourceFrequency,
  fields: data.fields, quality: data.profile, citywide: data.summary,
  headline: headline(data.groups),
  departments: groupSummaries(data.groups, "department").sort((a, b) => b.median - a.median),
  commonTitles: groupSummaries(data.groups, "title").sort((a, b) => b.count - a.count).slice(0, 20),
};
await mkdir("reports", { recursive: true });
await writeFile("reports/profile.json", JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify({ sourceUpdatedAt: report.sourceUpdatedAt, quality: report.quality, summary: report.citywide, headline: report.headline }, null, 2));
console.log("Full profile written to reports/profile.json (no employee names).");
