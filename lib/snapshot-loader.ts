import type { Snapshot } from "./wages.ts";
import { REFRESH_INTERVAL_MS } from "./updates.ts";

// A page-local prefetch: one request is shared by the welcome screen and entry.
// Nothing is persisted, and an expired result never becomes an offline fallback.
export function createSnapshotLoader() {
  let cached: { data: Snapshot; fetchedAt: number } | null = null;
  let pending: { controller: AbortController; promise: Promise<Snapshot> } | null = null;
  const clearPending = (controller: AbortController) => {
    if (pending?.controller === controller) pending = null;
  };

  return {
    load(): Promise<Snapshot> {
      if (cached && Date.now() - cached.fetchedAt < REFRESH_INTERVAL_MS) return Promise.resolve(cached.data);
      if (pending) return pending.promise;
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort("timeout"), 90000);
      const promise = (async () => {
        try {
          const response = await fetch("/api/wages", { cache: "no-store", signal: controller.signal });
          const body = await response.json() as Snapshot & { error?: string };
          if (!response.ok) throw new Error(body.error || "Seattle data could not be loaded.");
          if (!Array.isArray(body.groups) || !body.profile || !body.summary) throw new Error("Seattle data is not ready. Please try again.");
          if (controller.signal.aborted) throw new Error("The request was cancelled.");
          cached = { data: body, fetchedAt: Date.now() };
          return body;
        } catch (error) {
          if (controller.signal.reason === "timeout") throw new Error("The city’s data took too long to respond. Please try again.");
          throw error;
        } finally {
          clearTimeout(timeout);
          clearPending(controller);
        }
      })();
      pending = { controller, promise };
      return promise;
    },
    cancel() {
      pending?.controller.abort();
      pending = null;
    },
  };
}
