# Initial source profile

Dataset: City of Seattle Wage Data (`2khk-5ukd`), Seattle Department of Human Resources.

Profile retrieved September 23, 2026. Source rows last updated August 24, 2026, 15:52:25 UTC (08:52:25 PDT). The source metadata declares monthly updates. This document records the initial analysis; the page fetches current data independently.

## Fields and quality

| Source field | Type | Dashboard treatment |
| --- | --- | --- |
| department | text | Grouping; trim surrounding whitespace |
| job_title | text | Exact-title grouping; trim surrounding whitespace |
| hourly_rate | number | USD per hour; exclude missing, nonfinite, and nonpositive values |
| first_name | text | Excluded from wage queries |
| last_name | text | Excluded from wage queries |

- 14,823 records, all with valid positive hourly rates.
- 41 departments and 1,200 distinct job titles.
- No missing departments, job titles, or rates; no trimmed labels in this snapshot.
- 4,406 distinct department/title/rate combinations represent all 14,823 records. The 10,417 repeated combinations are preserved through their counts. They are not evidence of duplicate employees; personal identifiers are intentionally unavailable to this analysis.
- 380 job titles contain a single record. Charts therefore show group sizes and offer minimum-size filters.
- Rates span $21.51–$186.65. No statistically extreme values were removed solely because they were high or low.
- Median $55.06/hour; mean $56.6134/hour; 25th percentile $40.37 and 75th percentile $72.61.
- There are no date/year, hours-worked, overtime, benefits, FTE, tenure, or demographic columns. The refresh timestamp is not a wage-effective date or historical series.

## Supported headline

Among 17 departments with at least 100 valid records, Information Technology has the highest median ($76.565/hour, n=570) and Parks and Recreation the lowest ($33.47/hour, n=2,237). Their ratio is 2.28757, displayed as 2.3×. The unrounded values drive the ratio; money is displayed to cents.

The headline recomputes on every successful data refresh. This is a descriptive comparison of different job mixes, not an equal-work comparison or causal finding.

## Chart selection

1. Department rate comparisons expose differences while showing IQR, median/mean, and n.
2. A distribution view reveals the spread hidden by summary statistics. Citywide bin boundaries stay fixed when switching departments.
3. Common-title comparisons show the role mix contributing to department differences. Titles are selected by group size, not by unusually high rates.
4. Exact-title comparisons narrow the job-mix issue while retaining explicit caveats about tenure, pay steps, and assignment differences.

No trend chart: the source contains only the current snapshot. No synthetic history is inferred.

## Methods and limitations

Each source record has equal weight. Mean is the sum of rates times group counts divided by valid records. Median and quartiles use linear interpolation over the record-weighted sample (R type 7). IQR denotes the middle 50% of published rates, not a confidence interval. Repeated rates retain their full weight. Counts are records, not verified unique employees.

Missing labels, should later updates introduce them, remain visible as explicit unknown categories in general summaries. Unknown departments are excluded from headline comparisons; unknown departments/titles are excluded from exact-title cross-department matching. The source warns that exclusions may apply for vulnerable populations.

Source completeness is checked by matching weighted group counts to an independent count query. Every API page must succeed, and the source update marker must remain unchanged around the query. No partial fetch is displayed. Employee name columns are never selected in wage queries or shown.

Source: https://data.seattle.gov/City-Administration/City-of-Seattle-Wage-Data/2khk-5ukd/about_data
