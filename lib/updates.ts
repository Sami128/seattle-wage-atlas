export const REFRESH_HOURS = 24;
export const REFRESH_INTERVAL_MS = REFRESH_HOURS * 60 * 60 * 1000;

// Each open page schedules its own daily check; hidden/offline pages catch up
// when they become available. A manual check starts a new 24-hour interval.
export function createDailyRefresh(onRefresh: () => void, isAvailable: () => boolean, checkedAt: number) {
  let lastAttemptAt = Number.isFinite(checkedAt) ? Math.min(checkedAt, Date.now()) : Date.now();
  let timer: ReturnType<typeof setTimeout> | undefined;
  let stopped = false;
  const clearTimer = () => { clearTimeout(timer); timer = undefined; };
  const schedule = () => {
    clearTimer();
    if (!stopped && isAvailable()) timer = setTimeout(check, Math.max(0, lastAttemptAt + REFRESH_INTERVAL_MS - Date.now()));
  };
  const check = () => {
    clearTimer();
    if (stopped || !isAvailable()) return;
    if (Date.now() - lastAttemptAt >= REFRESH_INTERVAL_MS) {
      // Record attempts as well as successes so failures do not create a retry loop.
      lastAttemptAt = Date.now();
      onRefresh();
    }
    schedule();
  };
  return {
    check,
    recordCheck() { lastAttemptAt = Date.now(); schedule(); },
    stop() { stopped = true; clearTimer(); },
  };
}
