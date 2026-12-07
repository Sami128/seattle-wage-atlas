import assert from "node:assert/strict";
import test from "node:test";
import { createSnapshotLoader } from "../lib/snapshot-loader.ts";
import { REFRESH_INTERVAL_MS } from "../lib/updates.ts";

const snapshot = { groups: [], profile: { validRows: 10 }, summary: { count: 10 } };

test("welcome prefetch and an immediate entry click share one request", async t => {
  let complete;
  let calls = 0;
  t.mock.method(globalThis, "fetch", (_url, init) => {
    calls++;
    assert.equal(init.cache, "no-store");
    return new Promise(resolve => { complete = resolve; });
  });
  const loader = createSnapshotLoader();
  const prefetch = loader.load();
  const entry = loader.load();
  assert.equal(entry, prefetch);
  complete(Response.json(snapshot));
  assert.deepEqual(await entry, snapshot);
  assert.deepEqual(await loader.load(), snapshot);
  assert.equal(calls, 1);
});

test("expired prefetched data must refresh, and an upstream failure allows a retry", async t => {
  let now = 1000;
  let calls = 0;
  t.mock.method(Date, "now", () => now);
  t.mock.method(globalThis, "fetch", async () => {
    calls++;
    return calls === 2 ? Response.json({ error: "Source unavailable" }, { status: 502 }) : Response.json(snapshot);
  });
  const loader = createSnapshotLoader();
  await loader.load();
  now += 15 * 60 * 1000;
  await loader.load();
  assert.equal(calls, 1);
  now += REFRESH_INTERVAL_MS - 15 * 60 * 1000;
  await assert.rejects(loader.load(), /Source unavailable/);
  assert.deepEqual(await loader.load(), snapshot);
  assert.equal(calls, 3);
});

test("a new page opening fetches again even when the previous visit was recent", async t => {
  let calls = 0;
  t.mock.method(globalThis, "fetch", async () => { calls++; return Response.json(snapshot); });
  await createSnapshotLoader().load();
  await createSnapshotLoader().load();
  assert.equal(calls, 2);
});

test("cancelled prefetch cannot overwrite a later successful request", async t => {
  let firstResponse;
  let calls = 0;
  t.mock.method(globalThis, "fetch", () => {
    calls++;
    if (calls === 1) return new Promise(resolve => { firstResponse = resolve; });
    return Promise.resolve(Response.json(snapshot));
  });
  const loader = createSnapshotLoader();
  const oldRequest = loader.load();
  const rejected = assert.rejects(oldRequest, /cancelled/);
  loader.cancel();
  await loader.load();
  firstResponse(Response.json({ ...snapshot, summary: { count: 99 } }));
  await rejected;
  assert.deepEqual(await loader.load(), snapshot);
  assert.equal(calls, 2);
});
