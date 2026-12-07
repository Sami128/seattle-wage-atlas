export const SOURCE_URL = "https://data.seattle.gov/City-Administration/City-of-Seattle-Wage-Data/2khk-5ukd/about_data";
// SODA 2.1 remains a supported public API; SODA3 queries now require identification.
export const QUERY_URL = "https://data.seattle.gov/resource/2khk-5ukd.json";
export const META_URL = "https://data.seattle.gov/api/views/2khk-5ukd.json";
export const QUERY = "SELECT department, job_title, hourly_rate, count(*) as records GROUP BY department, job_title, hourly_rate ORDER BY department, job_title, hourly_rate";

export type WageGroup = { department: string; title: string; rate: number; count: number };
export type Summary = { count: number; median: number; mean: number; q1: number; q3: number; min: number; max: number };
export type NamedSummary = Summary & { name: string };
export type Profile = {
  sourceRows: number; validRows: number; missingDepartment: number; missingTitle: number;
  missingRate: number; invalidRate: number; nonPositiveRate: number; trimmedLabels: number;
  combinations: number; repeatedCombinations: number; departments: number; titles: number; singletonTitles: number;
};
export type Snapshot = {
  groups: WageGroup[]; profile: Profile; summary: Summary;
  sourceUpdatedAt: string | null; retrievedAt: string; sourceFrequency: string | null;
  fields: { name: string; type: string; included: boolean }[];
};
export type RawGroup = { department?: unknown; job_title?: unknown; hourly_rate?: unknown; records?: unknown };

export function summarize(groups: WageGroup[]): Summary {
  const sorted = [...groups].sort((a, b) => a.rate - b.rate);
  const count = sorted.reduce((sum, row) => sum + row.count, 0);
  if (!count) return { count: 0, median: 0, mean: 0, q1: 0, q3: 0, min: 0, max: 0 };
  function valueAt(index: number) {
    let total = 0;
    for (const row of sorted) { total += row.count; if (index < total) return row.rate; }
    return sorted[sorted.length - 1].rate;
  }
  // Linear-interpolated quantiles of the record-weighted sample (R type 7).
  function quantile(p: number) {
    const index = (count - 1) * p;
    const low = valueAt(Math.floor(index));
    return low + (valueAt(Math.ceil(index)) - low) * (index % 1);
  }
  return { count, median: quantile(0.5), mean: sorted.reduce((s, g) => s + g.rate * g.count, 0) / count, q1: quantile(0.25), q3: quantile(0.75), min: sorted[0].rate, max: sorted[sorted.length - 1].rate };
}

export function groupSummaries(groups: WageGroup[], key: "department" | "title"): NamedSummary[] {
  const buckets = new Map<string, WageGroup[]>();
  for (const row of groups) { const bucket = buckets.get(row[key]) ?? []; bucket.push(row); buckets.set(row[key], bucket); }
  return [...buckets].map(([name, rows]) => ({ name, ...summarize(rows) }));
}

export function sameTitleComparison(groups: WageGroup[], requestedTitle: string, minimum: number) {
  const byTitle = new Map<string, WageGroup[]>();
  for (const group of groups) {
    if (group.title === "(Missing title)" || group.department === "(Missing department)") continue;
    const bucket = byTitle.get(group.title) ?? [];
    bucket.push(group);
    byTitle.set(group.title, bucket);
  }
  const allTitles = [...byTitle].map(([name, rows]) => ({ name, departments: groupSummaries(rows, "department") }));
  const titles = allTitles.map(title => {
    const departments = title.departments.filter(row => row.count >= minimum);
    return { name: title.name, departments: departments.length, count: departments.reduce((sum, row) => sum + row.count, 0) };
  }).filter(title => title.departments >= 2).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  const selectedTitle = titles.some(title => title.name === requestedTitle) ? requestedTitle : titles[0]?.name ?? "";
  const departments = allTitles.find(title => title.name === selectedTitle)?.departments ?? [];
  return {
    titles,
    selectedTitle,
    rows: departments.filter(row => row.count >= minimum),
    hiddenDepartments: departments.filter(row => row.count < minimum).length,
    minimums: [1, 5, 10, 30].map(value => ({ value, departments: departments.filter(row => row.count >= value).length })),
  };
}

export function keyFindings(groups: WageGroup[]) {
  const summary = summarize(groups);
  if (!summary.count) return null;
  // Feature the largest eligible shared title, rather than selecting for its pay gap.
  const comparison = sameTitleComparison(groups, "", 5);
  const rows = [...comparison.rows].sort((a, b) => a.median - b.median || a.name.localeCompare(b.name));
  const low = rows[0], high = rows[rows.length - 1];
  return {
    summary,
    sharedTitle: rows.length >= 2 ? {
      name: comparison.selectedTitle,
      count: rows.reduce((sum, row) => sum + row.count, 0),
      departments: rows.length,
      minimum: 5,
      low,
      high,
      spread: high.median - low.median,
    } : null,
  };
}

export function profileGroups(raw: RawGroup[]) {
  const profile: Profile = { sourceRows: 0, validRows: 0, missingDepartment: 0, missingTitle: 0, missingRate: 0, invalidRate: 0, nonPositiveRate: 0, trimmedLabels: 0, combinations: raw.length, repeatedCombinations: 0, departments: 0, titles: 0, singletonTitles: 0 };
  const groups: WageGroup[] = [];
  for (const row of raw) {
    const count = Number(row.records);
    if (!Number.isSafeInteger(count) || count <= 0) throw new Error("Source returned an invalid group count.");
    profile.sourceRows += count;
    const dept = typeof row.department === "string" ? row.department : "";
    const title = typeof row.job_title === "string" ? row.job_title : "";
    if (!dept.trim()) profile.missingDepartment += count;
    if (!title.trim()) profile.missingTitle += count;
    if (dept !== dept.trim() || title !== title.trim()) profile.trimmedLabels += count;
    if (row.hourly_rate == null || String(row.hourly_rate).trim() === "") { profile.missingRate += count; continue; }
    const rate = Number(row.hourly_rate);
    if (!Number.isFinite(rate)) { profile.invalidRate += count; continue; }
    if (rate <= 0) { profile.nonPositiveRate += count; continue; }
    profile.validRows += count;
    groups.push({ department: dept.trim() || "(Missing department)", title: title.trim() || "(Missing title)", rate, count });
  }
  profile.repeatedCombinations = profile.sourceRows - profile.combinations;
  profile.departments = new Set(groups.map(g => g.department)).size;
  const titles = groupSummaries(groups, "title");
  profile.titles = titles.length;
  profile.singletonTitles = titles.filter(g => g.count === 1).length;
  return { groups, profile, summary: summarize(groups) };
}

export function headline(groups: WageGroup[]) {
  const eligible = groupSummaries(groups, "department").filter(g => g.count >= 100 && g.name !== "(Missing department)").sort((a, b) => b.median - a.median || a.name.localeCompare(b.name));
  if (eligible.length < 2) return null;
  const high = eligible[0], low = eligible[eligible.length - 1];
  return { high, low, ratio: high.median / low.median, departmentCount: eligible.length };
}

export function histogram(groups: WageGroup[], width = 10, domainMax?: number) {
  if (!groups.length && domainMax == null) return [];
  // Keep at most 30 readable bins if future source values expand the range.
  const max = domainMax ?? groups.reduce((result, g) => Math.max(result, g.rate), 0);
  const binWidth = Math.max(width, Math.ceil(max / 30 / width) * width);
  const bins = Array.from({ length: Math.floor(max / binWidth) + 1 }, (_, i) => ({ start: i * binWidth, end: (i + 1) * binWidth, count: 0 }));
  for (const group of groups) bins[Math.floor(group.rate / binWidth)].count += group.count;
  return bins;
}
