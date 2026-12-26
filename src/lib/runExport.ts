import { strToU8, zipSync } from "fflate";
import { getLanguage } from "@/lib/languages";

export interface ExportedRun {
  _creationTime: number;
  language: string;
  code: string;
  output?: string;
  error?: string;
}

// One run as a plain text file.
export function runToText(run: ExportedRun): string {
  const failed = run.error !== undefined;
  return [
    `Language: ${getLanguage(run.language)?.label ?? run.language}`,
    `Date: ${new Date(run._creationTime).toLocaleString()}`,
    `Status: ${failed ? "Failed" : "Succeeded"}`,
    "",
    "----- Code -----",
    run.code,
    "",
    failed ? "----- Error -----" : "----- Output -----",
    (failed ? run.error : run.output) ?? "",
    "",
  ].join("\n");
}

// For example "2026-12-25_22-30-05_python.txt", in the reader's own time zone.
export function runFileName(run: ExportedRun): string {
  const d = new Date(run._creationTime);
  const two = (n: number) => String(n).padStart(2, "0");
  const date = `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
  const time = `${two(d.getHours())}-${two(d.getMinutes())}-${two(d.getSeconds())}`;
  return `${date}_${time}_${run.language.replace(/[^a-z0-9]/gi, "")}.txt`;
}

export function zipRuns(runs: ExportedRun[]) {
  const files: Record<string, Uint8Array> = {};
  for (const run of runs) {
    const name = runFileName(run);
    let unique = name;
    // Two runs in the same second must not overwrite each other.
    for (let n = 2; unique in files; n++) unique = name.replace(/\.txt$/, `_${n}.txt`);
    files[unique] = strToU8(runToText(run));
  }
  return zipSync(files);
}

export function downloadFile(name: string, data: BlobPart, type: string) {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  // Some browsers start the download after click() returns.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
