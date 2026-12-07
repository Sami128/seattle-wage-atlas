# Seattle Wage Atlas

**An interactive dashboard of City of Seattle hourly pay, built on the city's live open data**

[Live demo](https://seattle-wage-atlas.sami-ahmady.workers.dev/) · [Portfolio](https://sami128.github.io)

## Problem

The City of Seattle publishes what it pays its employees: about 14,500 pay entries across 41 departments and 1,200 job titles. But it publishes them as a raw table, which few residents, job seekers or reporters will ever read. The obvious shortcut, comparing department averages, is misleading, because departments employ very different mixes of jobs. The data is public but not understandable, and a careless chart of it would tell the wrong story.

## Approach

I profiled the data before drawing anything, checking for missing values, invalid rates and small groups. The dashboard then leads with one finding, that median hourly rates vary 2.2× among larger departments, and offers four ways to test it: compare departments, break down the job mix, re-measure with median, mean and the full distribution, and check whether the gap holds for the same job title. Every chart shows the group size next to the number. I ruled out a saved copy of the data (it goes stale), a single chart of averages (misleading), a trend line (the city publishes no history) and showing employee names (not needed, so never requested). I built it with AI-assisted coding.

## Architecture

The Wage Atlas is a React web app on a Cloudflare Worker, with no database. When a visitor opens it, the browser calls one server route, `/api/wages`. That route asks Seattle's open data API for wage rows grouped by department, job title and hourly rate, and asks the dataset's details for its last update time and schedule. Before returning anything it checks the result: the grouped rows must add up to the city's own total, and the city's update time must be the same before and after the request. The browser then calculates medians and ranges from that one snapshot and draws the charts in plain HTML and CSS, with no chart library. It checks for new data when opened and every 24 hours while visible.

<p align="center"><img src="docs/architecture.svg" alt="Architecture: a visitor uses a React interface, which calls a server route on Cloudflare, which reads grouped wage rows and dataset details from Seattle Open Data" width="560"></p>

## Results

The result is a working public dashboard on live city data, not a static report.

| Evidence | What it shows |
| --- | --- |
| Working application | [Live demo](https://seattle-wage-atlas.sami-ahmady.workers.dev/) open to anyone with no sign-in |
| Live data | 14,534 pay entries across 41 departments and 1,207 job titles, from the city file last updated November 23, 2026 |
| Headline finding | Among 17 larger departments, median hourly rates run from $34.32 (Parks and Recreation) to $76.62 (Information Technology), a 2.2× difference |
| Automated tests | 23 tests pass, covering the statistics, the data checks and the update schedule |
| Data integrity | A partial or mismatched download is never shown; the page reports the failure and offers a retry instead |
| Privacy | Employee names are never requested from the city's API |
| Speed | The data route answered in 1.4 to 2.9 seconds in three checks, fetching and checking the city's data each time |

![Dashboard headline with the live data strip and update times](docs/02-desktop-headline.png)

![Filters, summary cards and the four ways to explore](docs/09-desktop-cards.png)

![Comparing departments and the most common job titles](docs/03-desktop-compare-departments.png)

![The rate distribution, and the same job title compared across departments](docs/05-desktop-same-title.png)

<p align="center">
  <img src="docs/06-phone-welcome.png" alt="Welcome screen on a phone" width="230">
  <img src="docs/07-phone-headline.png" alt="Dashboard headline on a phone" width="230">
  <img src="docs/08-phone-compare-departments.png" alt="Department comparison on a phone" width="230">
</p>

The dashboard has not been tested with real users, so there are no usage numbers. It describes one dataset: hourly rates, not annual earnings, with no history.

## Learning

- **A live data source can break without warning.** On October 30, 2026 the city's newer API began refusing requests without a sign-in, and the dashboard could no longer load its data. I moved it to the older public API that the city still supports and kept every data check. Building on someone else's API means planning for the day it changes.
- **Show the failure, not old numbers.** When the data can't be fetched, the page says so and offers a retry. It never falls back to sample data, because a wage figure that looks current but isn't is worse than an error.
- **An average is not the answer.** Department gaps mostly reflect different jobs, not unequal pay for the same work. That is why the dashboard adds the same-job-title comparison and states what the data can't prove.
- **"Live" needs explaining.** The city updates this file monthly, so the page shows two separate times: when the city last changed the data, and when the dashboard last checked.
- **What I would do next.** Save a snapshot each month so the dashboard can show change over time, and test it with real readers.

---

## Technical notes

No employee names are included in the wage query or dashboard response.

Both `/` and the older `/explore` URL initially show the introduction. The dashboard mounts only after the reader selects **Explore Seattle’s pay**; refreshing or opening either URL starts at the welcome screen again. The entry choice is not read from the URL, cookies, or browser storage. The introduction quietly prepares current data but never advances automatically. Clicking the button reuses that request and opens the dashboard only with a complete snapshot; if needed, the welcome screen displays a loading or retry state instead of showing an intermediate dashboard. Prefetched data older than 24 hours is fetched again before entry. Entering uses a brief animation that respects reduced-motion preferences.

## Run locally

Node.js 24 is recommended (`.nvmrc`). Dependencies are pinned in `package-lock.json`.

```sh
npm ci
npm run dev
```

Open the Local URL printed by the server (normally http://localhost:3000). Internet access to `data.seattle.gov` is required. No API key or database is currently required. The official API may impose rate limits or change anonymous access; failures are displayed explicitly.

```sh
npm run typecheck
npm run lint
npm test
npm run build
npm run profile
```

`npm run profile` fetches the current source and writes `reports/profile.json`. That report is a dated analysis artifact; the dashboard never uses it as a data fallback.

## Four views

1. Department median or mean, middle 50% interval, and group size. Minimum group-size control and a full summary table.
2. Ten most common matching job titles in the selected department, ranked by record count. Search and the minimum-size control apply.
3. Hourly-rate histogram for all departments or a chosen department. The citywide bin boundaries remain fixed across selections, with exact counts and shares available in a table; the mean/median selector re-measures the rankings.
4. The same exact job title across departments, with its own per-department minimum group size. A dynamic annotation shows where the broad department pattern holds or breaks. This view remains citywide.

The headline is recalculated from the highest and lowest department medians among departments with at least 100 valid records. It is always citywide. Group comparisons cannot establish unequal pay for equal work.

## Data flow and freshness

- Browser prefetches `GET /api/wages` on the welcome screen and hands the complete snapshot to the dashboard without another entry request. The dashboard checks every 24 hours while visible and online, or on manual refresh. Returning to a hidden tab or regaining connectivity checks only if the daily interval is overdue; each attempt resets that interval. A new page visit always fetches current data.
- The server queries Seattle’s supported public [SODA 2.1 resource endpoint](https://data.seattle.gov/resource/2khk-5ukd.json) using an explicitly limited and ordered SoQL query, selecting only `department`, `job_title`, `hourly_rate`, and `count(*) AS records`.
- Ordered, 1-indexed pages of up to 50,000 grouped combinations are fetched. Every combination keeps its record weight. A separate count query must match the accumulated total.
- The scrolling Data Brief uses the city’s live frequency metadata (currently Monthly), with a pause button, reduced-motion support, and a stationary reading option. No fixed release day or time is listed. New data appears at the next successful check, rather than instantaneously.
- [Source metadata](https://data.seattle.gov/api/views/2khk-5ukd.json) supplies `rowsUpdatedAt`. The update marker must be present and unchanged before and after the request; a changing snapshot is retried once. Only schema field names/types are retained from metadata, never cached personal values.
- Responses use `Cache-Control: no-store`. The page shows source-updated and retrieval times separately in Seattle time. A failed refresh retains only the last successful in-memory snapshot and marks it explicitly. Initial failures show an error and retry button, never sample data.
- Source rates are current hourly rates, not annual earnings. No dated historical snapshots are available in this dataset, so the dashboard contains no time trend.

## Analysis

See [analysis/PROFILE.md](analysis/PROFILE.md) for the initial findings and [reports/profile.json](reports/profile.json) for the reproducible numerical profile. Statistical code and API fetching are in `lib/`; the interface is in `app/dashboard.tsx`.

The project uses React, TypeScript, vinext/Vite, and the Sites Cloudflare Worker build. Charts are semantic HTML/CSS with numeric tables; there is no chart-library dependency. `public/og.png` is a generated social-preview asset, not source data.

Sources: [Seattle dataset](https://data.seattle.gov/City-Administration/City-of-Seattle-Wage-Data/2khk-5ukd/about_data), [official API reference](https://dev.socrata.com/foundry/data.seattle.gov/2khk-5ukd), [SODA API versions](https://dev.socrata.com/docs/endpoints).

See [analysis/DESIGN-NOTES.md](analysis/DESIGN-NOTES.md) for the reading journey, update cadence verification, and Space Needle artwork provenance and prompt.

## API change on October 30, 2026

The original SODA3 query endpoint began returning HTTP 403 (`authentication_required`), which was reproduced on October 30, 2026. SODA3 now requires an app token or authentication for queries; its provider confirms SODA 2.1 remains supported. This dashboard uses the public resource API for the same dataset, preserving grouped queries, complete pagination, total-count verification, source-update checks, and exclusion of employee names. It does not download the unfiltered employee file. The October 27, 2026, 09:06:10 PDT snapshot contains 14,735 source pay entries across 4,455 grouped combinations. These numbers describe the repair verification, not hardcoded dashboard data.
