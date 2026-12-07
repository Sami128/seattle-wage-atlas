import assert from "node:assert/strict";
import test from "node:test";
import { fetchSnapshot } from "../lib/source.ts";
import { META_URL, QUERY_URL } from "../lib/wages.ts";
const meta = { rowsUpdatedAt: 1787586745, metadata: { custom_fields: { "Refresh Frequency": { Frequency: "Monthly" } } }, columns: [
  { fieldName: "department", dataTypeName: "text" }, { fieldName: "job_title", dataTypeName: "text" },
  { fieldName: "hourly_rate", dataTypeName: "number" },
  { fieldName: "first_name", dataTypeName: "text", cachedContents: { top: [{ item: "PRIVATE_VALUE" }] } },
] };
const groups = [{ department: "A", job_title: "Role", hourly_rate: "25", records: "4" }];
const queryFrom = url => new URL(url).searchParams.get("$query");
function mockFetch(t, handler) {
  const original = globalThis.fetch;
  globalThis.fetch = async (url, init) => {
    const value = await handler(url, init);
    return value instanceof Response ? value : Response.json(value);
  };
  t.after(() => { globalThis.fetch = original; });
}
test("live query never selects employee names and response discards cached personal metadata", async t => {
  mockFetch(t, (url, init) => {
    assert.equal(init.cache, "no-store");
    if (url === META_URL) return meta;
    const query = queryFrom(url);
    assert.equal(new URL(url).origin + new URL(url).pathname, QUERY_URL);
    assert.equal(init.method, "GET");
    assert.equal(init.body, undefined);
    assert.doesNotMatch(query, /first_name|last_name|SELECT\s+\*/i);
    assert.match(query, /LIMIT \d+ OFFSET \d+$/);
    return query.includes("AS total") ? [{ total: "4" }] : groups;
  });
  const data = await fetchSnapshot();
  assert.equal(data.profile.sourceRows, 4);
  assert.equal(data.sourceFrequency, "Monthly");
  assert.equal(data.sourceUpdatedAt, "2026-08-24T15:52:25.000Z");
  assert.equal(data.summary.median, 25);
  assert.doesNotMatch(JSON.stringify(data), /PRIVATE_VALUE|cachedContents/);
  assert.equal(data.fields.find(f => f.name === "first_name").included, false);
});
test("mismatched totals and upstream failures are rejected, never shown as partial data", async t => {
  mockFetch(t, (url, init) => url === META_URL ? meta : queryFrom(url).includes("AS total") ? [{ total: "5" }] : groups);
  await assert.rejects(fetchSnapshot(), /total did not match/);
  globalThis.fetch = async () => new Response("Unavailable", { status: 503 });
  await assert.rejects(fetchSnapshot(), /HTTP 503/);
});
test("a changing source is retried once then rejected", async t => {
  let metadataCalls = 0;
  mockFetch(t, (url, init) => url === META_URL ? { ...meta, rowsUpdatedAt: ++metadataCalls } : queryFrom(url).includes("AS total") ? [{ total: "4" }] : groups);
  await assert.rejects(fetchSnapshot(), /updated the dataset/);
  assert.equal(metadataCalls, 4);
});
test("pagination fetches the next page and verifies the combined record count", async t => {
  const pages = [];
  mockFetch(t, (url, init) => {
    if (url === META_URL) return meta;
    const query = queryFrom(url);
    if (query.includes("AS total")) return [{ total: "50001" }];
    assert.match(query, /ORDER BY department, job_title, hourly_rate LIMIT 50000 OFFSET \d+$/);
    const offset = Number(query.match(/OFFSET (\d+)$/)[1]);
    pages.push(offset);
    return Array.from({ length: offset === 0 ? 50000 : 1 }, () => ({ department: "A", job_title: "Role", hourly_rate: "25", records: "1" }));
  });
  const result = await fetchSnapshot();
  assert.deepEqual(pages, [0, 50000]); assert.equal(result.profile.sourceRows, 50001);
});

test("missing update markers cannot silently pass snapshot consistency checks", async t => {
  mockFetch(t, () => ({ ...meta, rowsUpdatedAt: undefined }));
  await assert.rejects(fetchSnapshot(), /update timestamp is unavailable/);
});


test("an unspecified source frequency is not advertised as monthly", async t => {
  mockFetch(t, (url, init) => url === META_URL ? { ...meta, metadata: undefined } : queryFrom(url).includes("AS total") ? [{ total: "4" }] : groups);
  const data = await fetchSnapshot();
  assert.equal(data.sourceFrequency, null);
});
