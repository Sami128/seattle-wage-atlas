"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { SOURCE_URL, keyFindings } from "../lib/wages";
import { REFRESH_HOURS } from "../lib/updates";
import type { Snapshot } from "../lib/wages";

function subscribeToConnection(notify: () => void) {
  window.addEventListener("online", notify);
  window.addEventListener("offline", notify);
  return () => {
    window.removeEventListener("online", notify);
    window.removeEventListener("offline", notify);
  };
}
const connectionState = () => navigator.onLine;
const serverConnectionState = () => true;
const money = (value: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2 }).format(value);

export default function UpdateBrief({ data, error, updatedAt }: { data: Snapshot | null; error: string; updatedAt: string }) {
  const [paused, setPaused] = useState(false);
  const online = useSyncExternalStore(subscribeToConnection, connectionState, serverConnectionState);
  const live = online && !!data && !error;
  const label = !online ? "OFFLINE" : error ? "CHECK FAILED" : data ? "LIVE DATA" : "CONNECTING";
  const findings = useMemo(() => data ? keyFindings(data.groups) : null, [data]);
  const findingMessages: string[] = [];
  if (findings) {
    findingMessages.push(`The middle half of city hourly rates falls between ${money(findings.summary.q1)} and ${money(findings.summary.q3)}, based on ${findings.summary.count.toLocaleString("en-US")} pay entries.`);
    const title = findings.sharedTitle;
    if (title) findingMessages.push(`${title.name}: department medians ${title.spread < 0.005 ? `are all ${money(title.low.median)}/hr` : `span ${money(title.low.median)}–${money(title.high.median)}/hr`}. Based on ${title.count.toLocaleString("en-US")} pay entries across ${title.departments} departments, with at least ${title.minimum} each.`);
  }
  const updates = [
    data?.sourceFrequency ? `City-published update frequency: ${data.sourceFrequency}. No fixed release date or time is listed.` : "Source update frequency: awaiting confirmation from the city’s metadata.",
    `Automatically checks when opened and every ${REFRESH_HOURS} hours while visible. If a check is due while you are away, it runs when you return. Check for updates is available anytime.`,
    !online ? "You are offline. Showing the last successful snapshot; any overdue daily check runs when your connection returns." : error ? (data ? "Refresh unsuccessful: showing the last successful snapshot. See “Dashboard last checked” below, or use Check for updates to retry." : "Source currently unavailable. Use Check for updates to retry.") : data ? `City data last updated: ${updatedAt}. This is the city’s file-update time, not today’s dashboard check.` : "Connecting to Seattle Open Data to verify the current snapshot.",
    data ? `${data.profile.validRows.toLocaleString("en-US")} pay entries across ${data.profile.departments} departments. A pay entry is one row in the city’s employee wage file; counts are not verified unique people.` : "A pay entry is one row in the city’s employee wage file; counts are not verified unique people. Smaller groups deserve extra care.",
    "Rates are USD per hour, not annual earnings. Employee names are excluded. No historical time trend is inferred.",
  ];
  const messages = [...findingMessages.map(text => ({ text, finding: true })), ...updates.map(text => ({ text, finding: false }))];
  // Keep the reading pace steady when longer titles or additional findings appear.
  const duration = Math.max(110, Math.ceil(messages.reduce((length, message) => length + message.text.length + (message.finding ? 12 : 0), 0) / 9));

  return <section className={`update-brief ${paused ? "is-paused" : ""} ${error || !online ? "has-error" : ""}`} aria-label="Key findings, data updates, and important reading notes">
    <div className="ticker-bar">
      <div className="ticker-label" title={live ? `City API data · checks on opening and every ${REFRESH_HOURS} hours while visible` : "See the update notes and last successful check below"}><span className={`status-dot ${live ? "is-live" : ""}`} aria-hidden="true" /><span>{label}</span></div>
      <div className="ticker-window" aria-hidden="true"><div className="ticker-track" style={{ animationDuration: `${duration}s` }}>{[0, 1].map(copy => <ul className="ticker-group" key={copy}>{messages.map(message => <li key={message.text}><span className="ticker-separator">◆</span><span>{message.finding && <strong className="ticker-finding-tag">KEY FINDING</strong>}{message.text}</span></li>)}</ul>)}</div></div>
      <button className="ticker-motion" type="button" onClick={() => setPaused(!paused)} aria-pressed={paused} aria-label={paused ? "Resume ticker animations" : "Pause ticker animations"}><span aria-hidden="true">{paused ? "▶" : "Ⅱ"}</span>{paused ? "Play" : "Pause"}</button>
    </div>
    <details className="brief-details"><summary>Read all updates <span aria-hidden="true">↗</span></summary><div className="brief-expanded"><ul>{messages.map(message => <li key={message.text}>{message.finding && <strong>Key finding: </strong>}{message.text}</li>)}</ul>{findings?.sharedTitle && <p className="brief-finding-note">The title finding features the largest shared-title group with at least five pay entries per department. Matching titles alone do not establish equal work. These findings describe the citywide snapshot and update after each successful refresh.</p>}<a href={SOURCE_URL} target="_blank" rel="noreferrer">View the city’s source and update information ↗</a></div></details>
  </section>;
}
