import { loader } from "@monaco-editor/react";

// The editor is downloaded from a public CDN. This is the same version as the monaco-editor
// package in package.json, so `npm audit` checks what the browser really runs.
// tests/security/headers.test.ts fails if the two differ.
export const MONACO_VERSION = "0.58.0";

loader.config({ paths: { vs: `https://cdn.jsdelivr.net/npm/monaco-editor@${MONACO_VERSION}/min/vs` } });
