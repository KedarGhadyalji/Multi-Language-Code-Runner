// Fails when npm knows of a high or critical problem in a dependency that is not accepted.
import { execSync } from "node:child_process";
import { judge } from "./audit-rules.mjs";

let output;
try {
  output = execSync("npm audit --json", { encoding: "utf8", maxBuffer: 20_000_000 });
} catch (error) {
  // npm audit exits with an error when it finds anything; the report is still on stdout.
  output = error.stdout;
}

const { failing, noted } = judge(JSON.parse(output), new Date().toISOString().slice(0, 10));
for (const a of noted) console.log(`noted   ${a.severity.padEnd(8)} ${a.name} ${a.id}: ${a.title}`);
for (const a of failing) console.error(`FAILED  ${a.severity.padEnd(8)} ${a.name} ${a.id}: ${a.title}`);
console.log(failing.length ? "Dependency audit failed." : "Dependency audit passed.");
process.exit(failing.length ? 1 : 0);
