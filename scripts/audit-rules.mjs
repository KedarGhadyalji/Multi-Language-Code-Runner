// Advisories we have looked at and accepted for now. Each one stops being accepted after its
// date, so it has to be looked at again.
export const ACCEPTED = {
  "GHSA-hrxw-jjj6-2g2j": {
    until: "2027-03-31",
    reason:
      "DOMPurify inside monaco-editor. The flaw needs the SAFE_FOR_TEMPLATES option, which the editor does not turn on, and no newer editor release fixes it yet.",
  },
};

// Sorts the output of `npm audit --json` into advisories that must fail the check and ones that
// are only mentioned. Low and moderate advisories never fail it.
/**
 * @param {any} report
 * @param {string} today as YYYY-MM-DD
 * @param {Record<string, { until: string, reason: string }>} [accepted]
 */
export function judge(report, today, accepted = ACCEPTED) {
  if (!report?.vulnerabilities) throw new Error("npm audit did not return a report");

  const found = new Map();
  for (const pkg of Object.values(report.vulnerabilities)) {
    for (const via of pkg.via) {
      // A string only names the package the problem comes through.
      if (typeof via === "string") continue;
      found.set(via.url.split("/").pop(), { name: via.name, severity: via.severity, title: via.title });
    }
  }

  const failing = [];
  const noted = [];
  for (const [id, advisory] of found) {
    const serious = advisory.severity === "high" || advisory.severity === "critical";
    const allowed = accepted[id] && today <= accepted[id].until;
    (serious && !allowed ? failing : noted).push({ id, ...advisory });
  }
  return { failing, noted };
}
