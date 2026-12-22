// @vitest-environment node
import { existsSync } from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { LANGUAGE_IDS, LANGUAGES, getLanguage, isSupportedLanguage } from "../../src/lib/languages";
import { parseExecuteRequest } from "../../src/lib/execution/validate";
import { runJdoodle } from "../../src/lib/execution/providers/jdoodle";
import { runOnlineCompiler } from "../../src/lib/execution/providers/onlinecompiler";

const fetchMock = vi.fn();
vi.stubGlobal("fetch", fetchMock);

beforeEach(() => {
  vi.clearAllMocks();
  process.env.JDOODLE_CLIENT_ID = "id";
  process.env.JDOODLE_CLIENT_SECRET = "sec";
  process.env.ONLINECOMPILER_API_KEY = "key";
});

describe("language registry", () => {
  it("defines every field for every language", () => {
    for (const [key, l] of Object.entries(LANGUAGES)) {
      expect(l.id, key).toBe(key);
      for (const field of ["label", "logoPath", "monacoLanguage", "defaultCode"] as const) {
        expect(typeof l[field] === "string" && l[field].trim().length > 0, `${key}.${field}`).toBe(true);
      }
      for (const v of [l.jdoodle.language, l.jdoodle.versionIndex, l.onlinecompiler.language, l.onlinecompiler.fileName]) {
        expect(typeof v === "string" && v.length > 0, `${key} provider mapping`).toBe(true);
      }
    }
  });

  it("has unique labels and every logo file exists in /public", () => {
    const labels = Object.values(LANGUAGES).map((l) => l.label);
    expect(new Set(labels).size).toBe(labels.length);
    for (const l of Object.values(LANGUAGES)) {
      expect(existsSync(path.join(__dirname, "../../public", l.logoPath)), l.logoPath).toBe(true);
    }
  });

  it("Java's file name matches the class in its starter code", () => {
    expect(LANGUAGES.java.onlinecompiler.fileName).toBe("Main.java");
    expect(LANGUAGES.java.defaultCode).toMatch(/public\s+class\s+Main\b/);
  });

  it("only accepts its own languages, not inherited object names", () => {
    expect(LANGUAGE_IDS).toHaveLength(10);
    for (const id of LANGUAGE_IDS) expect(isSupportedLanguage(id)).toBe(true);
    for (const bad of ["php", "constructor", "__proto__", "toString", "", 5, null]) {
      expect(isSupportedLanguage(bad)).toBe(false);
    }
    expect(getLanguage("constructor")).toBeUndefined();
    expect(getLanguage("python")?.label).toBe("Python");
  });

  it("request validation accepts exactly the registry's languages", () => {
    for (const id of LANGUAGE_IDS) {
      expect(parseExecuteRequest({ language: id, files: [{ content: "x" }] }).ok, id).toBe(true);
    }
    expect(parseExecuteRequest({ language: "php", files: [{ content: "x" }] }).ok).toBe(false);
  });

  it("both providers can build a request for every language", async () => {
    for (const id of LANGUAGE_IDS) {
      fetchMock.mockResolvedValueOnce(new Response(JSON.stringify({ output: "ok", statusCode: 200 }), { status: 200 }));
      await runJdoodle({ language: id, code: "x", signal: new AbortController().signal });
      expect(JSON.parse(fetchMock.mock.calls.at(-1)![1].body).language, id).toBe(LANGUAGES[id].jdoodle.language);

      fetchMock.mockResolvedValueOnce(new Response(JSON.stringify({ run: { stdout: "ok", stderr: "", code: 0 } }), { status: 200 }));
      await runOnlineCompiler({ language: id, code: "x", signal: new AbortController().signal });
      const sent = JSON.parse(fetchMock.mock.calls.at(-1)![1].body);
      expect(sent.language, id).toBe(LANGUAGES[id].onlinecompiler.language);
      expect(sent.files[0].name, id).toBe(LANGUAGES[id].onlinecompiler.fileName);
    }
  });
});
