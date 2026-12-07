import assert from "node:assert/strict";
import test from "node:test";
import { profileGroups, summarize, groupSummaries, headline, histogram, sameTitleComparison, keyFindings } from "../lib/wages.ts";

const row = (rate, count = 1, department = "A", title = "Role") => ({ rate, count, department, title });

test("statistics weight repeated rates as records and interpolate quartiles", () => {
  assert.deepEqual(summarize([row(10, 2), row(20, 2)]), { count: 4, median: 15, mean: 15, q1: 10, q3: 20, min: 10, max: 20 });
  const weighted = summarize([row(10, 9), row(100)]);
  assert.equal(weighted.median, 10);
  assert.equal(weighted.mean, 19);
  assert.equal(weighted.q3, 10);
  assert.equal(summarize([row(10), row(20), row(30), row(40)]).q1, 17.5);
});

test("profiling retains counts, reports bad rates, and preserves missing group labels", () => {
  const { groups, profile } = profileGroups([
    { department: " A ", job_title: "Role", hourly_rate: "10", records: "3" },
    { department: "", hourly_rate: "20", records: "2" },
    { department: "A", job_title: "Role", records: "1" },
    { department: "A", job_title: "Role", hourly_rate: "garbage", records: "1" },
    { department: "A", job_title: "Role", hourly_rate: "0", records: "2" },
  ]);
  assert.equal(profile.sourceRows, 9); assert.equal(profile.validRows, 5);
  assert.equal(profile.missingRate, 1); assert.equal(profile.invalidRate, 1); assert.equal(profile.nonPositiveRate, 2);
  assert.equal(profile.missingDepartment, 2); assert.equal(profile.missingTitle, 2); assert.equal(profile.trimmedLabels, 3);
  assert.equal(groups[0].department, "A"); assert.equal(groups[1].title, "(Missing title)");
  assert.equal(profile.repeatedCombinations, 4);
  assert.throws(() => profileGroups([{ hourly_rate: "10", records: "1.5" }]), /invalid group count/);
});

test("headline cutoff is based on valid record counts, with safe empty handling", () => {
  const groups = [row(10, 100, "Low"), row(40, 100, "High"), row(500, 99, "Small")];
  const result = headline(groups);
  assert.equal(result.high.name, "High"); assert.equal(result.ratio, 4); assert.equal(result.departmentCount, 2);
  assert.equal(headline([row(10, 99)]), null); assert.equal(headline([]), null);
  assert.equal(headline([row(10, 100, "(Missing department)"), row(40, 100, "A")]), null);
  const cleaned = profileGroups([{ department: "A", job_title: "Role", hourly_rate: "10", records: "99" }, { department: "A", hourly_rate: "0", records: "1" }]);
  assert.equal(headline(cleaned.groups), null);
  assert.equal(groupSummaries(groups, "department")[0].count, 100);
});

test("histogram uses weighted counts, exclusive upper bounds, and stable citywide bins", () => {
  const bins = histogram([row(10, 3), row(19.99, 2), row(20, 1)], 10, 100);
  assert.equal(bins.length, 11); assert.equal(bins[1].count, 5); assert.equal(bins[2].count, 1);
  assert.equal(bins.reduce((sum, b) => sum + b.count, 0), 6);
  assert.equal(histogram([row(10)], 10, 100).length, bins.length);
  assert.deepEqual(histogram([]), []);
});

test("same-title filters constrain each other and count only the departments shown", () => {
  const groups = [
    row(20, 3, "A", "Analyst"), row(30, 3, "A", "Analyst"),
    row(40, 5, "B", "Analyst"), row(50, 2, "C", "Analyst"),
    row(60, 30, "A", "Manager"), row(70, 30, "B", "Manager"),
    row(80, 200, "A", "Single-department role"),
    row(90, 500, "(Missing department)", "Analyst"),
    row(20, 100, "A", "(Missing title)"), row(30, 100, "B", "(Missing title)"),
  ];
  const analyst = sameTitleComparison(groups, "Analyst", 5);
  assert.equal(analyst.selectedTitle, "Analyst");
  assert.deepEqual(analyst.titles.find(title => title.name === "Analyst"), { name: "Analyst", departments: 2, count: 11 });
  assert.equal(analyst.rows.length, 2);
  assert.equal(analyst.hiddenDepartments, 1);
  assert.deepEqual(analyst.minimums.map(option => option.departments), [3, 2, 0, 0]);
  assert.equal(analyst.titles.some(title => title.name === "Single-department role"), false);
  assert.equal(analyst.titles.some(title => title.name === "(Missing title)"), false);

  const manager = sameTitleComparison(groups, "Manager", 5);
  assert.deepEqual(manager.minimums.map(option => option.departments), [2, 2, 2, 2]);
  const higherMinimum = sameTitleComparison(groups, manager.selectedTitle, 30);
  assert.deepEqual(higherMinimum.titles.map(title => title.name), ["Manager"]);
  assert.equal(higherMinimum.selectedTitle, "Manager");
  assert.equal(sameTitleComparison(groups, "Manager", 1).titles.length, 2);
});

test("same-title refresh and empty states never present a single-department comparison", () => {
  const groups = [row(20, 10, "A", "Old title"), row(30, 5, "A", "Current title"), row(40, 5, "B", "Current title")];
  const refreshed = sameTitleComparison(groups, "Old title", 5);
  assert.equal(refreshed.selectedTitle, "Current title");
  assert.equal(refreshed.rows.length, 2);
  const empty = sameTitleComparison(groups, "Current title", 30);
  assert.equal(empty.selectedTitle, "");
  assert.deepEqual(empty.titles, []);
  assert.deepEqual(empty.rows, []);
  assert.equal(sameTitleComparison([], "", 5).selectedTitle, "");
});

test("key findings feature the largest eligible title, not the largest pay gap", () => {
  const groups = [
    row(20, 20, "A", "Common role"), row(30, 20, "B", "Common role"), row(100, 4, "C", "Common role"),
    row(10, 5, "A", "Rare role"), row(200, 5, "B", "Rare role"),
    row(500, 1000, "A", "Single-department role"),
    row(60, 500, "(Missing department)", "Common role"),
  ];
  const findings = keyFindings(groups);
  assert.deepEqual(findings.summary, summarize(groups));
  assert.equal(findings.sharedTitle.name, "Common role");
  assert.equal(findings.sharedTitle.count, 40);
  assert.equal(findings.sharedTitle.departments, 2);
  assert.equal(findings.sharedTitle.low.median, 20);
  assert.equal(findings.sharedTitle.high.median, 30);
  assert.equal(findings.sharedTitle.spread, 10);
  assert.equal(keyFindings([row(20, 2, "A"), row(40, 2, "B")]).sharedTitle, null);
  assert.equal(keyFindings([]), null);
});
