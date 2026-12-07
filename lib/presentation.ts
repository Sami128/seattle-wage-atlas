export const PAY_ENTRY_EXPLANATION = "A pay entry is one row in the city’s employee wage file. It lists a department, job title, and hourly rate. Counts describe entries, not a verified number of different people; names and employee identifiers are excluded from this dashboard.";

export function pacificStamp(value: string | null): string {
  if (!value) return "Not provided by the city";
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "Date unavailable";
  return new Intl.DateTimeFormat("en-US", {
    year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "2-digit",
    hour12: true, timeZone: "America/Los_Angeles", timeZoneName: "short",
  }).format(date);
}
