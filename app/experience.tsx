"use client";

import { useEffect, useRef, useState } from "react";
import Dashboard from "./dashboard";
import Welcome from "./welcome";
import { createSnapshotLoader } from "../lib/snapshot-loader";
import type { Snapshot } from "../lib/wages";

export default function Experience() {
  // Deliberately local to this mounted page: URLs and saved browser state
  // must never skip the reader's explicit choice on a fresh visit.
  const [openedSnapshot, setOpenedSnapshot] = useState<Snapshot | null>(null);
  const [opening, setOpening] = useState(false);
  const [error, setError] = useState(false);
  const [loader] = useState(createSnapshotLoader);
  const stage = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Fetch quietly; receiving data never advances past the welcome screen.
    void loader.load().catch(() => {});
    return () => loader.cancel();
  }, [loader]);

  useEffect(() => {
    if (!openedSnapshot) return;
    window.scrollTo({ top: 0, behavior: "instant" });
    stage.current?.focus({ preventScroll: true });
  }, [openedSnapshot]);

  const enter = async () => {
    if (opening) return;
    setOpening(true);
    setError(false);
    try { setOpenedSnapshot(await loader.load()); }
    catch { setError(true); }
    finally { setOpening(false); }
  };

  return openedSnapshot
    ? <div ref={stage} className="dashboard-stage" tabIndex={-1} aria-label="Seattle wage dashboard"><Dashboard initialData={openedSnapshot} /></div>
    : <Welcome onEnter={() => void enter()} opening={opening} error={error} />;
}
