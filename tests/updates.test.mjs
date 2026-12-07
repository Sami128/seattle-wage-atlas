import assert from "node:assert/strict";
import test from "node:test";
import { createDailyRefresh } from "../lib/updates.ts";

const hour = 60 * 60 * 1000;

test("automatic checks wait a full day and stop when the page unmounts", t => {
  t.mock.timers.enable({ apis: ["Date", "setTimeout"], now: 1000 });
  let checks = 0;
  const schedule = createDailyRefresh(() => { checks++; }, () => true, Date.now());
  schedule.check();
  t.mock.timers.tick(15 * 60 * 1000);
  schedule.check(); // Returning to a still-fresh tab.
  assert.equal(checks, 0);
  t.mock.timers.tick(24 * hour - 15 * 60 * 1000);
  assert.equal(checks, 1);
  t.mock.timers.tick(24 * hour);
  assert.equal(checks, 2);
  schedule.stop();
  t.mock.timers.tick(48 * hour);
  schedule.check();
  assert.equal(checks, 2);
});

test("hidden or offline pages make one overdue check when available again", t => {
  t.mock.timers.enable({ apis: ["Date", "setTimeout"], now: 1000 });
  let checks = 0, available = true;
  const schedule = createDailyRefresh(() => { checks++; }, () => available, Date.now());
  schedule.check();
  available = false;
  schedule.check();
  t.mock.timers.tick(48 * hour);
  assert.equal(checks, 0);
  available = true;
  schedule.check();
  assert.equal(checks, 1);
  schedule.check(); // Repeated visibility/online events do not refetch.
  t.mock.timers.tick(hour);
  schedule.check();
  assert.equal(checks, 1);
  schedule.stop();
});

test("manual checks restart the daily interval and attempts do not retry in a loop", t => {
  t.mock.timers.enable({ apis: ["Date", "setTimeout"], now: 1000 });
  let checks = 0;
  const schedule = createDailyRefresh(() => { checks++; }, () => true, Date.now());
  schedule.check();
  t.mock.timers.tick(12 * hour);
  schedule.recordCheck(); // Manual request, whether it succeeds or fails.
  t.mock.timers.tick(12 * hour);
  assert.equal(checks, 0);
  t.mock.timers.tick(12 * hour);
  assert.equal(checks, 1);
  schedule.check();
  t.mock.timers.tick(hour);
  assert.equal(checks, 1);
  schedule.stop();
});
