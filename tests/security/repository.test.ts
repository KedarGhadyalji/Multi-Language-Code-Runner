// @vitest-environment node
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { judge } from "../../scripts/audit-rules.mjs";

const advisory = (id: string, severity: string) => ({
  name: "pkg", severity, title: "problem", url: `https://github.com/advisories/${id}`,
});
const report = (...via: unknown[]) => ({ vulnerabilities: { pkg: { via } } });
const accepted = { "GHSA-known": { until: "2027-03-31", reason: "checked" } };

describe("dependency audit rules", () => {
  it("fails on a new high or critical advisory, not on lower ones", () => {
    const result = judge(
      report(advisory("GHSA-a", "high"), advisory("GHSA-b", "critical"), advisory("GHSA-c", "moderate"), "other"),
      "2026-12-26",
      accepted,
    );
    expect(result.failing.map((a) => a.id)).toEqual(["GHSA-a", "GHSA-b"]);
    expect(result.noted.map((a) => a.id)).toEqual(["GHSA-c"]);
  });

  it("accepts a reviewed advisory only until its date", () => {
    const known = report(advisory("GHSA-known", "high"));
    expect(judge(known, "2027-03-31", accepted).failing).toHaveLength(0);
    expect(judge(known, "2027-04-01", accepted).failing).toHaveLength(1);
  });

  it("does not pass when npm returns an error instead of a report", () => {
    expect(() => judge({ error: {} }, "2026-12-26")).toThrow(/did not return a report/);
  });
});

describe("workflows", () => {
  it("pins every action to a full commit ID", () => {
    const dir = path.resolve(import.meta.dirname, "../../.github/workflows");
    const uses = fs
      .readdirSync(dir)
      .flatMap((file) => [...fs.readFileSync(path.join(dir, file), "utf8").matchAll(/uses:\s*(\S+)/g)])
      .map((match) => match[1]);
    expect(uses.length).toBeGreaterThan(0);
    for (const action of uses) expect(action).toMatch(/@[0-9a-f]{40}$/);
  });
});
