import assert from "node:assert/strict";
import test from "node:test";
import { pacificStamp } from "../lib/presentation.ts";
const normalize = value => value.replace(/[\u00a0\u202f]/g, " ");
test("source timestamp is August 24 at 8:52 AM Pacific daylight time", () => {
  const value = normalize(pacificStamp("2026-08-24T15:52:25.000Z"));
  assert.match(value, /August 24, 2026/); assert.match(value, /8:52 AM PDT/);
});
test("dashboard check timestamp is a separate September event", () => {
  const value = normalize(pacificStamp("2026-09-23T13:44:00.000Z"));
  assert.match(value, /September 23, 2026/); assert.match(value, /6:44 AM PDT/);
});
test("Pacific formatting respects standard time and crossing midnight", () => {
  assert.match(normalize(pacificStamp("2026-01-15T15:52:00.000Z")), /7:52 AM PST/);
  assert.match(pacificStamp("2026-09-23T01:00:00.000Z"), /September 22, 2026/);
  assert.equal(pacificStamp(null), "Not provided by the city");
  assert.equal(pacificStamp("invalid"), "Date unavailable");
});
