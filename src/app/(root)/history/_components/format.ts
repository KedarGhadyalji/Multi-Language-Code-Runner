const formatter = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });

export function formatRunTime(timestampMs: number): string {
  return formatter.format(new Date(timestampMs));
}
