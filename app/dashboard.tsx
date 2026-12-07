"use client";

import UpdateBrief from "./update-brief";
import ViewNavigation, { BackToViews } from "./view-navigation";
import InfoTip, { InfoTipProvider } from "./info-tip";
import { pacificStamp as stamp, PAY_ENTRY_EXPLANATION } from "../lib/presentation";
import { createDailyRefresh, REFRESH_HOURS } from "../lib/updates";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { SOURCE_URL, groupSummaries, headline, histogram, sameTitleComparison, summarize } from "../lib/wages";
import type { NamedSummary, Snapshot, Summary } from "../lib/wages";

type Metric = "median" | "mean";
const money = (n: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2 }).format(n);
const number = (n: number) => n.toLocaleString("en-US");

function Ranks({ rows, metric, city, selected, onSelect }: { rows: NamedSummary[]; metric: Metric; city?: number; selected?: string; onSelect?: (name: string) => void }) {
  const max = Math.ceil(Math.max(10, city ?? 0, ...rows.map(r => Math.max(r.q3, r[metric]))) / 10) * 10;
  if (!rows.length) return <p className="empty">No groups meet these filters. Lower the minimum group size or clear the search.</p>;
  return <div className="ranking">
    <div className="rank-columns"><span>Group</span><span>USD / hour · 0–{max}</span><span>{metric}</span><span>Pay entries <InfoTip label="What does this count mean?">{PAY_ENTRY_EXPLANATION}</InfoTip></span></div>
    {rows.map(row => <div className={`rank-row ${row.name === selected ? "selected" : ""}`} key={row.name}>
      {onSelect ? <button className="rank-label rank-button" onClick={() => onSelect(row.name)} aria-pressed={selected === row.name}>{row.name}</button> : <div className="rank-label">{row.name}</div>}
      <div className="bar-track" role="img" aria-label={`${row.name}: ${metric} ${money(row[metric])}, middle 50 percent ${money(row.q1)} to ${money(row.q3)}, ${number(row.count)} pay entries`} title={`Median ${money(row.median)} · Mean ${money(row.mean)} · Middle 50% ${money(row.q1)}–${money(row.q3)} · Range ${money(row.min)}–${money(row.max)} · Based on ${number(row.count)} pay entries`}>
        {city != null && <span className="city-marker" style={{ left: `${city / max * 100}%` }} />}
        <span className="range-bar" style={{ left: `${row.q1 / max * 100}%`, width: `${Math.max(0.4, (row.q3 - row.q1) / max * 100)}%` }} />
        <span className="rate-dot" style={{ left: `${row[metric] / max * 100}%` }} />
      </div>
      <strong>{money(row[metric])}</strong><small>{number(row.count)}</small>
    </div>)}
  </div>;
}
function DataTable({ rows }: { rows: NamedSummary[] }) {
  return <details className="table-details"><summary>View exact summary statistics</summary><div className="table-scroll"><table><caption>Values in USD per hour. Pay entries count rows in the city’s employee wage file, not verified unique people.</caption><thead><tr><th scope="col">Group</th><th scope="col">Pay entries</th><th scope="col">Median</th><th scope="col">Mean</th><th scope="col">25th pct.</th><th scope="col">75th pct.</th><th scope="col">Min</th><th scope="col">Max</th></tr></thead><tbody>{rows.map(row => <tr key={row.name}><th scope="row">{row.name}</th><td>{number(row.count)}</td>{(["median", "mean", "q1", "q3", "min", "max"] as const).map(key => <td key={key}>{money(row[key])}</td>)}</tr>)}</tbody></table></div></details>;
}
function Legend({ metric, city }: { metric: Metric; city?: number }) {
  return <div className="legend"><span><i className="legend-dot" />{metric === "median" ? "Median" : "Mean"}</span><span><i className="legend-range" />Middle 50% of pay entries</span>{city != null && <span><i className="legend-city" />City {metric} {money(city)}</span>}</div>;
}
function Stats({ summary, departments, titles, label }: { summary: Summary; departments: number; titles: number; label: string }) {
  return <section className="stats" aria-label={`Summary for ${label}`}><div><span>Pay entries <InfoTip label="What is a pay entry?">{PAY_ENTRY_EXPLANATION}</InfoTip></span><strong>{number(summary.count)}</strong><small>{label}</small></div><div><span>Median hourly rate <InfoTip label="What does median mean?">Sort the hourly rates from lowest to highest. The median is the middle rate. It is less affected by unusually high or low rates than the average.</InfoTip></span><strong>{money(summary.median)}<small>/ hr</small></strong><small>Mean {money(summary.mean)} / hr</small></div><div><span>Departments / job titles</span><strong>{number(departments)} <small>/</small> {number(titles)}</strong><small>Distinct groups in this selection</small></div><div><span>Middle half of rates <InfoTip label="What does the middle half mean?">Half of the pay entries fall inside this range. A quarter are at or below the lower end, and a quarter are at or above the upper end.</InfoTip></span><strong className="range-stat">{money(summary.q1)}–{money(summary.q3)}</strong><small>The central half of hourly rates</small></div></section>;
}

export default function Dashboard({ initialData }: { initialData: Snapshot }) {
  const [data, setData] = useState<Snapshot | null>(initialData);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [department, setDepartment] = useState("");
  const [metric, setMetric] = useState<Metric>("median");
  const [minimum, setMinimum] = useState(30);
  const [search, setSearch] = useState("");
  const [allDepartments, setAllDepartments] = useState(false);
  const [title, setTitle] = useState("");
  const [titleMinimum, setTitleMinimum] = useState(5);
  const [inspectedRate, setInspectedRate] = useState<number | null>(null);
  const requestRef = useRef<AbortController | null>(null);
  const refreshSchedule = useRef<ReturnType<typeof createDailyRefresh> | null>(null);
  const refresh = useCallback(async () => {
    refreshSchedule.current?.recordCheck();
    requestRef.current?.abort();
    const controller = new AbortController(); requestRef.current = controller;
    const timeout = setTimeout(() => controller.abort("timeout"), 90000);
    setLoading(true); setError("");
    try {
      const response = await fetch("/api/wages", { cache: "no-store", signal: controller.signal });
      const body = await response.json() as Snapshot & { error?: string };
      if (!response.ok) throw new Error(body.error || "Seattle data could not be loaded.");
      setData(body as Snapshot);
    } catch (cause) {
      if (!controller.signal.aborted || controller.signal.reason === "timeout") setError(cause instanceof Error && !controller.signal.aborted ? cause.message : "The source took too long to respond. Please try again.");
    } finally { clearTimeout(timeout); if (requestRef.current === controller) setLoading(false); }
  }, []);
  useEffect(() => {
    const schedule = createDailyRefresh(
      () => { void refresh(); },
      () => document.visibilityState === "visible" && navigator.onLine,
      Date.parse(initialData.retrievedAt),
    );
    refreshSchedule.current = schedule;
    schedule.check();
    document.addEventListener("visibilitychange", schedule.check);
    window.addEventListener("online", schedule.check);
    window.addEventListener("offline", schedule.check);
    return () => {
      schedule.stop();
      refreshSchedule.current = null;
      document.removeEventListener("visibilitychange", schedule.check);
      window.removeEventListener("online", schedule.check);
      window.removeEventListener("offline", schedule.check);
      requestRef.current?.abort();
    };
  }, [refresh, initialData.retrievedAt]);
  const departments = useMemo(() => data ? groupSummaries(data.groups, "department") : [], [data]);
  const departmentValue = departments.some(d => d.name === department) ? department : "";
  const filtered = useMemo(() => data?.groups.filter(g => !departmentValue || g.department === departmentValue) ?? [], [data, departmentValue]);
  const selectedSummary = useMemo(() => summarize(filtered), [filtered]);
  const jobGroups = useMemo(() => groupSummaries(filtered, "title"), [filtered]);
  const finding = useMemo(() => data ? headline(data.groups) : null, [data]);
  const departmentRows = useMemo(() => departments.filter(g => g.count >= minimum).sort((a, b) => b[metric] - a[metric] || b.count - a.count), [departments, minimum, metric]);
  const visibleDepartments = allDepartments ? departmentRows : departmentRows.slice(0, 12);
  const jobRows = useMemo(() => jobGroups.filter(g => g.count >= minimum && g.name.toLowerCase().includes(search.toLowerCase())).sort((a, b) => b.count - a.count || b[metric] - a[metric]), [jobGroups, minimum, search, metric]);
  const visibleJobs = jobRows.slice(0, 10);
  const bins = useMemo(() => histogram(filtered, 10, data?.summary.max), [filtered, data]);
  const peak = Math.max(1, ...bins.map(b => b.count));
  const inspectedBin = bins.find(bin => bin.start === inspectedRate);
  const crossComparison = useMemo(() => sameTitleComparison(data?.groups ?? [], title, titleMinimum), [data, title, titleMinimum]);
  const { titles: crossTitles, selectedTitle } = crossComparison;
  const crossRows = useMemo(() => [...crossComparison.rows].sort((a, b) => b[metric] - a[metric] || a.name.localeCompare(b.name)), [crossComparison, metric]);
  const crossEntryCount = crossRows.reduce((sum, row) => sum + row.count, 0);

  return <InfoTipProvider><main className="shell" id="overview">
    <a className="skip-link" href="#explore">Skip to dashboard controls</a>
    {/* Native navigation also animates the return to the introduction. */}
    {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
    <header className="masthead"><a className="brand" href="/" aria-label="Seattle Wage Atlas — back to introduction">SEATTLE <span>/</span> WAGE ATLAS</a><nav><a href="#explore">Explore</a><a href="#methodology">Data & methodology</a><a className="external-link" href={SOURCE_URL} target="_blank" rel="noreferrer">City source ↗</a></nav></header>
    <UpdateBrief data={data} error={error} updatedAt={stamp(data?.sourceUpdatedAt ?? null)} />
    <section className="hero" aria-labelledby="headline"><div className="seattle-watermark" aria-hidden="true"><div className="landmark-halo" /><div className="landmark-art" /><span>SEATTLE, WASHINGTON</span></div><p className="eyebrow">THE SHAPE OF CITY PAY <span className="live-pill">{error ? "SOURCE CHECK FAILED" : "AUTO-REFRESH"}</span></p>
      <h1 id="headline">{finding ? <>Among larger departments,{' '}<br />median hourly rates vary by <em>{finding.ratio.toFixed(1)}×.</em></> : <>Explore the shape of<br /><em>Seattle’s hourly rates.</em></>}</h1>
      <p className="hero-description">{finding ? <>From {money(finding.low.median)} in {finding.low.name} (based on {number(finding.low.count)} pay entries) to {money(finding.high.median)} in {finding.high.name} (based on {number(finding.high.count)} pay entries). Explore the jobs and group sizes behind the difference.</> : "A current view of city hourly rates, by department and job title. Every comparison includes group sizes and summary statistics."}</p>
      <p className="count-explainer">Counts show entries in the city’s employee wage file. <InfoTip label="Are these counts employees?">{PAY_ENTRY_EXPLANATION}</InfoTip></p>
      <p className="hero-note">{finding ? `Citywide finding · ${finding.departmentCount} departments with at least 100 pay entries. ` : "Current snapshot. "}Different job mixes contribute to department differences; this is not an equal-work pay comparison.</p>
      <div className="hero-actions"><a className="explore-button" href="#explore">Explore the data <span aria-hidden="true">↓</span></a><a className="reading-link" href="#methodology">How to read this dashboard <span aria-hidden="true">↗</span></a></div>
    </section>
    <section className="source-line date-panel" aria-label="Source update and dashboard check times">
      <div className="date-block"><span className="date-label">City data last updated</span><strong>{data ? stamp(data.sourceUpdatedAt) : "Checking the city’s timestamp…"}</strong><small>When Seattle last changed the source file.</small></div>
      <div className="date-block"><span className="date-label">Dashboard last checked</span><strong>{data ? stamp(data.retrievedAt) : "Connecting to Seattle Open Data…"}</strong><small>When this page last successfully fetched the data.</small></div>
      <div className="date-action"><span>All times are Seattle local time (Pacific).</span><button onClick={() => void refresh()} disabled={loading} className="refresh-button">{loading ? "Checking…" : "↻ Check for updates"}</button></div>
    </section>
    {error && <div className="error-banner" role="alert"><strong>{data ? "Refresh failed — showing the last successful fetch." : "The city source could not be loaded."}</strong><p>{error} {data ? "“Dashboard last checked” shows when this saved snapshot was fetched." : "Use Check for updates to retry. No sample data is substituted."}</p></div>}
    <p className="sr-only" role="status" aria-live="polite">{loading ? "Loading current wage data" : data ? `Loaded ${number(data.profile.validRows)} valid pay entries` : "Wage data unavailable"}</p>
    {data ? <>
      <div className="explore-heading" id="explore"><div><p className="eyebrow">EXPLORE THE DATA</p><h2>Explore hourly pay by department</h2></div><p>Please choose a department below, or view all departments.</p></div>
      <section className="filters" aria-label="Dashboard filters"><label className="department-filter">Explore a department<select value={departmentValue} onChange={e => setDepartment(e.target.value)}><option value="">All departments</option>{[...departments].sort((a, b) => a.name.localeCompare(b.name)).map(d => <option value={d.name} key={d.name}>{d.name} — {number(d.count)} pay entries</option>)}</select></label><label>Measure to compare<select value={metric} onChange={e => setMetric(e.target.value as Metric)}><option value="median">Median — the middle rate</option><option value="mean">Mean — the average rate</option></select></label><label>Smallest group to show<select value={minimum} onChange={e => setMinimum(Number(e.target.value))}>{[1, 5, 10, 30, 100].map(n => <option key={n} value={n}>{n} pay entries</option>)}</select></label><button className="text-button reset" onClick={() => { setDepartment(""); setMetric("median"); setMinimum(30); setSearch(""); setTitle(""); setTitleMinimum(5); setAllDepartments(false); setInspectedRate(null); }}>Reset filters</button></section>
      <p className="filter-note"><strong>{departmentValue ? `Selected: ${departmentValue}.` : "Viewing all departments."}</strong> This selection changes the summary, distribution, and job-title views. Department rankings and same-title comparisons stay citywide. Minimum group size applies to the rankings.</p>
      <Stats summary={selectedSummary} departments={new Set(filtered.map(g => g.department)).size} titles={jobGroups.length} label={departmentValue || "All departments"} />
      <ViewNavigation />
      <div className="chart-grid">
        <section className="panel" aria-labelledby="departments-title"><div className="panel-heading"><div><p className="eyebrow">01 / COMPARE DEPARTMENTS</p><h2 id="departments-title" tabIndex={-1}>Where do rates differ?</h2><p>Citywide · ranked by {metric}. Select a department label to explore its jobs.</p></div><span className="panel-count">{departmentRows.length} groups</span></div><Legend metric={metric} city={data.summary[metric]} /><Ranks rows={visibleDepartments} metric={metric} city={data.summary[metric]} selected={departmentValue} onSelect={name => setDepartment(name === departmentValue ? "" : name)} /><div className="chart-footer"><span>Showing {visibleDepartments.length} of {departmentRows.length} eligible departments</span>{departmentRows.length > 12 && <button className="text-button" onClick={() => setAllDepartments(!allDepartments)}>{allDepartments ? "Show top 12" : "Show all departments"} {allDepartments ? "↑" : "↓"}</button>}</div><DataTable rows={departmentRows} /><BackToViews /></section>
        <section className="panel" aria-labelledby="titles-title"><div className="panel-heading"><div><p className="eyebrow">02 / BREAK DOWN THE JOB MIX</p><h2 id="titles-title" tabIndex={-1}>The most common roles.</h2><p>{departmentValue || "All departments"} · largest groups first</p></div><span className="panel-count">Top 10</span></div><label className="search-label"><span className="sr-only">Search job titles</span><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search a job title…" type="search" /></label><Legend metric={metric} /><Ranks rows={visibleJobs} metric={metric} /><div className="chart-footer"><span>Showing {visibleJobs.length} of {jobRows.length} matching titles · at least {minimum} pay entries each</span></div><DataTable rows={jobRows} /><BackToViews /></section>
        <section className="panel" aria-labelledby="distribution-title"><div className="panel-heading"><div><p className="eyebrow">03 / RE-MEASURE THE PATTERN</p><h2 id="distribution-title" tabIndex={-1}>Look beyond one average.</h2><p>{departmentValue || "All departments"} · {number(selectedSummary.count)} pay entries. Switch median and mean above to re-measure the rankings.</p></div><span className="panel-count">{bins.length ? money(bins[0].end - bins[0].start) : "$10"} ranges</span></div><div className="distribution-summary"><span>Median <strong>{money(selectedSummary.median)}</strong></span><span>Mean <strong>{money(selectedSummary.mean)}</strong></span></div><p className="chart-instruction">Tap or click a bar to see what its count means. This explains the range without changing your filters.</p><div className="hist-label">Share of selected pay entries · highest bar {((peak / selectedSummary.count) * 100).toFixed(1)}%</div><div className="histogram" role="group" aria-label={`Hourly-rate distribution in ${bins.length} pay ranges. Exact counts and percentages are in the table below.`}>{bins.map(bin => <div className="hist-column" key={bin.start}><button type="button" className={`hist-bar ${inspectedRate === bin.start ? "is-inspected" : ""}`} title={`${money(bin.start)} to under ${money(bin.end)} per hour: ${number(bin.count)} pay entries. Click for an explanation.`} aria-label={`${money(bin.start)} to under ${money(bin.end)} per hour: ${number(bin.count)} pay entries. Show explanation.`} aria-pressed={inspectedRate === bin.start} onClick={() => setInspectedRate(current => current === bin.start ? null : bin.start)}><span className="hist-fill" aria-hidden="true" style={{ height: `${bin.count / peak * 100}%` }} /></button><span>{bin.start % ((bins[0]?.end ?? 10) * 4) === 0 ? `$${bin.start}` : ""}</span></div>)}</div><div className="hist-axis">Hourly rate (USD) · for example, $70–$80 means $70 up to, but not including, $80</div>{inspectedBin && <div className="pay-range-detail" role="status"><button type="button" aria-label="Close pay-range explanation" onClick={() => setInspectedRate(null)}>×</button><strong>{number(inspectedBin.count)} pay entries list a rate from {money(inspectedBin.start)} up to, but not including, {money(inspectedBin.end)} per hour.</strong><p>That is {(inspectedBin.count / selectedSummary.count * 100).toFixed(1)}% of the entries {departmentValue ? `in ${departmentValue}` : "across all departments"}. Each entry is a row in the city’s employee wage file; this is not a verified count of different people.</p></div>}<div className="insight-note"><span className="note-mark">↳</span><p>The middle half of pay entries falls between <strong>{money(selectedSummary.q1)}</strong> and <strong>{money(selectedSummary.q3)}</strong>. Observed rates span {money(selectedSummary.min)}–{money(selectedSummary.max)}.</p></div><details className="table-details"><summary>View distribution counts</summary><div className="table-scroll"><table><caption>Hourly pay ranges in USD</caption><thead><tr><th scope="col">Rate interval</th><th scope="col">Pay entries</th><th scope="col">Share</th></tr></thead><tbody>{bins.map(bin => <tr key={bin.start}><th scope="row">{money(bin.start)} to &lt;{money(bin.end)}</th><td>{number(bin.count)}</td><td>{(bin.count / selectedSummary.count * 100).toFixed(1)}%</td></tr>)}</tbody></table></div></details><BackToViews /></section>
        <section className="panel" aria-labelledby="same-title">
          <div className="panel-heading"><div><p className="eyebrow">04 / FIND EXCEPTIONS</p><h2 id="same-title" tabIndex={-1}>Does the gap hold within a title?</h2><p>Compare the same job title across departments. These two filters work together and apply only to this chart.</p></div></div>
          <div className="cross-controls">
            <label htmlFor="comparison-title">Job title
              <select id="comparison-title" value={selectedTitle} disabled={!crossTitles.length} aria-describedby="comparison-title-help" onChange={e => setTitle(e.target.value)}>
                {crossTitles.length ? crossTitles.map(t => <option value={t.name} key={t.name}>{t.name} — {t.departments} departments · {number(t.count)} pay entries</option>) : <option value="">No titles meet this minimum</option>}
              </select>
              <small id="comparison-title-help">Only titles with at least two departments meeting the minimum appear. Lower the minimum to see more titles.</small>
            </label>
            <label htmlFor="comparison-minimum">Minimum pay entries per department
              <select id="comparison-minimum" value={titleMinimum} aria-describedby="comparison-minimum-help" onChange={e => { setTitle(selectedTitle); setTitleMinimum(Number(e.target.value)); }}>
                {crossComparison.minimums.map(option => <option key={option.value} value={option.value} disabled={!!selectedTitle && option.departments < 2}>{option.value}+ entries{selectedTitle ? ` — ${option.departments} ${option.departments === 1 ? "department" : "departments"}` : ""}</option>)}
              </select>
              <small id="comparison-minimum-help">Higher minimums hide smaller groups. Choices leaving fewer than two departments for this title are unavailable.</small>
            </label>
          </div>
          <p className="comparison-status" role="status" aria-live="polite" aria-atomic="true">{selectedTitle ? <>Comparing <strong>{selectedTitle}</strong> across <strong>{crossRows.length} departments</strong> · {number(crossEntryCount)} pay entries shown.</> : "No titles can be compared at this minimum."}</p>
          {crossRows.length >= 2 ? <><Legend metric={metric} /><Ranks rows={crossRows} metric={metric} /></> : <div className="empty"><p>{titleMinimum > 1 ? "Please lower the minimum to find titles shared by at least two departments." : "No job title in this snapshot is shared by at least two departments."}</p>{titleMinimum > 1 && <button className="text-button" onClick={() => { setTitle(""); setTitleMinimum(1); }}>Show all shared titles</button>}</div>}
          <div className="chart-footer"><span>{selectedTitle && <>{crossComparison.hiddenDepartments ? `${crossComparison.hiddenDepartments} ${crossComparison.hiddenDepartments === 1 ? "department is" : "departments are"} below the ${titleMinimum}-entry minimum for this title.` : "All departments with this title meet the minimum."} </>}The department filter above does not change this comparison.</span></div><div className="insight-note"><span className="note-mark">↳</span><div>{crossRows.length >= 2 && <p className="exception-finding">{(() => {
          const low = crossRows[crossRows.length - 1], high = crossRows[0];
          const spread = high[metric] - low[metric];
          return spread < 0.005
            ? <>For <strong>{selectedTitle}</strong>, the {metric} is the same across all {crossRows.length} eligible departments: <strong>{money(high[metric])}/hr</strong>. The department-wide difference does not hold for this title’s {metric}.</>
            : <>For <strong>{selectedTitle}</strong>, department {metric}s range from <strong>{money(low[metric])}</strong> ({low.name}, based on {number(low.count)} pay entries) to <strong>{money(high[metric])}</strong> ({high.name}, based on {number(high.count)} pay entries): a <strong>{money(spread)}/hr</strong> spread.</>;
        })()}</p>}<p>Matching a title narrows the comparison, but pay steps, tenure, and assignments are not in this dataset. These differences do not establish unequal pay for equal work.</p></div></div><DataTable rows={crossRows} /><BackToViews /></section>
      </div>
      <section className="methodology" id="methodology"><div className="method-heading"><p className="eyebrow">THE DATA BEHIND THE VIEW</p><h2>About this data</h2><p>Calculated from the same live snapshot as the charts.</p></div>
      <div className="quality-grid"><div><strong>{number(data.profile.sourceRows)}</strong><span>City pay entries</span></div><div><strong>{number(data.profile.sourceRows - data.profile.validRows)}</strong><span>Rates excluded</span></div><div><strong>{number(data.profile.missingDepartment + data.profile.missingTitle)}</strong><span>Missing group labels</span></div><div><strong>{number(data.profile.singletonTitles)}</strong><span>Titles with only 1 pay entry</span></div></div><div className="method-columns"><div><h3>What is measured</h3><p>Published hourly rates in USD, not annual earnings or total compensation. Each source record has equal weight. A pay entry is one row in the city’s employee wage file. Entry counts are not verified counts of unique people because names and employee identifiers are excluded from this dashboard. The city notes that exclusions may apply for vulnerable populations.</p><h3>A current snapshot</h3><p>The city lists its update frequency as {data.sourceFrequency ? <strong>{data.sourceFrequency.toLowerCase()}</strong> : "not specified"}; no fixed release day or time is listed. We fetch the current API when the page opens and every {REFRESH_HOURS} hours while the dashboard is visible and online. If a daily check is due while the tab is hidden or offline, it runs when you return or reconnect. You can select Check for updates anytime; each check starts a new daily interval. New city data appears at the next successful check; this is periodic polling, not an instantaneous feed. “City data last updated” and “Dashboard last checked” show these different events separately, both in Seattle’s Pacific time. There is no dated history in this dataset, so no time trend is drawn.</p></div><div><h3>Cleaning & summary statistics</h3><p>Missing rates: {number(data.profile.missingRate)}; nonnumeric or nonfinite: {number(data.profile.invalidRate)}; zero or negative: {number(data.profile.nonPositiveRate)}. These rates are excluded. Missing departments ({number(data.profile.missingDepartment)}) and titles ({number(data.profile.missingTitle)}) are labeled explicitly. Surrounding whitespace was trimmed on {number(data.profile.trimmedLabels)} pay entries; title spelling and case are retained.</p><p>The API returns {number(data.profile.combinations)} department/title/rate combinations, representing {number(data.profile.sourceRows)} pay entries. The {number(data.profile.repeatedCombinations)} repeated combinations are retained through their counts; matching rates do not prove duplicate employees. Median, mean, and linearly interpolated quartiles are weighted by these counts. The middle 50% is a distribution range, not a confidence interval.</p></div><div><h3>Comparison limits</h3><p>Department rankings combine different jobs. The headline always compares citywide department medians for groups with at least 100 pay entries, regardless of chart filters. Chart thresholds control small groups; smaller groups remain more sensitive to individual pay entries. No demographic, tenure, hours-worked, or benefits fields are available.</p><h3>Names stay out</h3><p>The source has first- and last-name fields. Our query selects only department, job title, hourly rate, and grouped entry counts. Employee names are never requested in wage rows, returned by our dashboard API, or displayed.</p></div></div><details className="table-details schema-details"><summary>Inspect the source fields and query</summary><div className="table-scroll"><table><caption>Source schema; personal-name columns are excluded from wage queries</caption><thead><tr><th scope="col">Field</th><th scope="col">Source type</th><th scope="col">Use</th></tr></thead><tbody>{data.fields.map(f => <tr key={f.name}><th scope="row">{f.name}</th><td>{f.type}</td><td>{f.included ? "Included in analysis" : "Excluded from wage query"}</td></tr>)}</tbody></table></div><pre>SELECT department, job_title, hourly_rate, count(*) AS records{`\n`}GROUP BY department, job_title, hourly_rate{`\n`}ORDER BY department, job_title, hourly_rate</pre><p>All result pages are fetched. The source update marker is checked before and after fetching; a changing snapshot is retried. No partial result is displayed.</p></details></section>
    </> : <section className="loading-panel" id="explore"><h2>{loading ? "Profiling the current city data…" : "Ready when the source is available."}</h2><p>We’re checking departments, job titles, hourly rates, and entry counts before drawing the charts.</p></section>}
    <footer><div><strong>SEATTLE / WAGE ATLAS</strong><span>A clearer view of public data.</span><a className="back-to-top" href="#overview">Back to overview ↑</a></div><div><a href={SOURCE_URL} target="_blank" rel="noreferrer">City of Seattle Wage Data ↗</a><span>Seattle Department of Human Resources · Dataset 2khk-5ukd</span></div></footer>
  </main></InfoTipProvider>;
}
