"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const views = [
  { id: "departments-title", number: "01", label: "Compare", detail: "Departments side by side" },
  { id: "titles-title", number: "02", label: "Break down", detail: "Look inside the job mix" },
  { id: "distribution-title", number: "03", label: "Re-measure", detail: "Mean, median, and distribution" },
  { id: "same-title", number: "04", label: "Find exceptions", detail: "Check whether the gap holds" },
] as const;

export default function ViewNavigation() {
  const [selected, setSelected] = useState<string | null>(null);
  const navigation = useRef<HTMLElement>(null);
  const selectedPanel = useRef<HTMLElement | null>(null);
  const arrival = useRef<Animation | null>(null);

  const clearSelection = useCallback(() => {
    arrival.current?.cancel();
    selectedPanel.current?.classList.remove("is-selected-view");
    selectedPanel.current = null;
    setSelected(null);
  }, []);

  const visit = useCallback((id: string, updateHistory: boolean) => {
    const heading = document.getElementById(id);
    const panel = heading?.closest<HTMLElement>(".chart-grid .panel");
    if (!heading || !panel) return;

    // Repeated clicks replay the cue; changing views removes the previous cue.
    arrival.current?.cancel();
    selectedPanel.current?.classList.remove("is-selected-view");
    selectedPanel.current = panel;
    panel.classList.add("is-selected-view");
    setSelected(id);

    const nav = navigation.current;
    const offset = nav && getComputedStyle(nav).position === "sticky" ? nav.offsetHeight + 20 : 20;
    panel.style.scrollMarginTop = `${offset}px`;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (updateHistory && window.location.hash !== `#${id}`) {
      window.history.pushState(window.history.state, "", `#${id}`);
    }
    heading.focus({ preventScroll: true });
    panel.scrollIntoView({ behavior: reducedMotion ? "instant" : "smooth", block: "start" });

    if (!reducedMotion && typeof panel.animate === "function") {
      arrival.current = panel.animate([
        { backgroundColor: "#eaf1fe", borderColor: "#2e6eed", boxShadow: "0 0 0 4px #c9ddff", offset: 0 },
        { backgroundColor: "#eaf1fe", borderColor: "#2e6eed", boxShadow: "0 0 0 4px #c9ddff", offset: 0.35 },
        { backgroundColor: "#fcfdff", borderColor: "#6da0ff", boxShadow: "0 0 0 1px #d2d7e0", offset: 1 },
      ], { duration: 2800, easing: "ease-out" });
    }
  }, []);

  useEffect(() => {
    const followHash = () => {
      const id = window.location.hash.slice(1);
      if (views.some(view => view.id === id)) visit(id, false);
      else clearSelection();
    };
    const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const stopMotion = () => { if (motionPreference.matches) arrival.current?.cancel(); };
    window.addEventListener("hashchange", followHash);
    motionPreference.addEventListener("change", stopMotion);
    return () => {
      window.removeEventListener("hashchange", followHash);
      motionPreference.removeEventListener("change", stopMotion);
      arrival.current?.cancel();
      selectedPanel.current?.classList.remove("is-selected-view");
    };
  }, [visit, clearSelection]);

  return <nav ref={navigation} className="analysis-moves" id="chart-views" tabIndex={-1} aria-label="Four ways to explore the data">
    {views.map(view => <a key={view.id} href={`#${view.id}`} aria-current={selected === view.id ? "location" : undefined}
      onClick={event => {
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        visit(view.id, true);
      }}>
      <span>{view.number}</span><strong>{view.label}</strong><small>{view.detail}</small><b aria-hidden="true">{selected === view.id ? "✓" : "↗"}</b>
    </a>)}
  </nav>;
}

export function BackToViews() {
  return <a className="back-to-views" href="#chart-views">Back to the four views <span aria-hidden="true">↑</span></a>;
}
