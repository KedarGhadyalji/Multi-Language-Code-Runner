// @vitest-environment node
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import { clerkHost, contentSecurityPolicy, securityHeaders } from "../../src/lib/security/headers";
import { MAX_OUTPUT_CHARS } from "../../src/lib/execution/config";
import { MAX_OUTPUT_CHARS as STORED_LIMIT } from "../../convex/codeExecutions";

vi.mock("@monaco-editor/react", () => ({ loader: { config: vi.fn() } }));

const key = "pk_test_" + btoa("demo.clerk.accounts.dev$");
const options = { clerkPublishableKey: key, convexUrl: "https://demo.convex.cloud", enforce: false, dev: false };

describe("security headers", () => {
  it("reads the Clerk host from the publishable key and ignores rubbish", () => {
    expect(clerkHost(key)).toBe("demo.clerk.accounts.dev");
    expect(clerkHost("pk_test_!!!")).toBeNull();
    expect(clerkHost(undefined)).toBeNull();
  });

  it("only reports by default, and blocks when enforced", () => {
    expect(securityHeaders(options)[0].key).toBe("Content-Security-Policy-Report-Only");
    const enforced = securityHeaders({ ...options, enforce: true })[0];
    expect(enforced.key).toBe("Content-Security-Policy");
    expect(enforced.value).toContain("frame-ancestors 'none'");
  });

  it("allows Clerk and Convex, and no eval in production", () => {
    const policy = contentSecurityPolicy(options);
    expect(policy).toContain("https://demo.clerk.accounts.dev");
    expect(policy).toContain("wss://demo.convex.cloud");
    expect(policy).not.toContain("unsafe-eval");
    expect(contentSecurityPolicy({ ...options, dev: true })).toContain("unsafe-eval");
  });

  it("sends the other protective headers", () => {
    const names = securityHeaders(options).map((h) => h.key);
    expect(names).toEqual(expect.arrayContaining([
      "X-Content-Type-Options", "X-Frame-Options", "Referrer-Policy", "Permissions-Policy", "Strict-Transport-Security",
    ]));
  });
});

describe("versions and limits that must match", () => {
  it("loads the same editor version that is installed and audited", async () => {
    const { MONACO_VERSION } = await import("../../src/lib/monacoLoader");
    const root = path.resolve(import.meta.dirname, "../..");
    const installed = JSON.parse(fs.readFileSync(path.join(root, "node_modules/monaco-editor/package.json"), "utf8"));
    const declared = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
    expect(MONACO_VERSION).toBe(installed.version);
    expect(declared.dependencies["monaco-editor"]).toBe(MONACO_VERSION);
  });

  it("never returns more output than history can store", () => {
    expect(MAX_OUTPUT_CHARS).toBeLessThanOrEqual(STORED_LIMIT);
  });
});
