// Server-side allow-list. A language that is not a key here is rejected with 400
// before any provider credit is spent. (Stage 4 will merge this with the client's
// LANGUAGE_CONFIG into one shared source of truth.)
//
// jdoodle.versionIndex values come from the original code and are UNVERIFIED against
// the current JDoodle docs. onlinecompiler names follow that vendor's Piston-compatible
// endpoint and are UNVERIFIED until tested with a real key.
export interface LanguageMapping {
  jdoodle: { language: string; versionIndex: string };
  onlinecompiler: { language: string; fileName: string };
}

export const EXECUTION_LANGUAGES: Record<string, LanguageMapping> = {
  javascript: { jdoodle: { language: "nodejs", versionIndex: "5" }, onlinecompiler: { language: "javascript", fileName: "main.js" } },
  typescript: { jdoodle: { language: "typescript", versionIndex: "1" }, onlinecompiler: { language: "typescript", fileName: "main.ts" } },
  python: { jdoodle: { language: "python3", versionIndex: "5" }, onlinecompiler: { language: "python", fileName: "main.py" } },
  java: { jdoodle: { language: "java", versionIndex: "4" }, onlinecompiler: { language: "java", fileName: "Main.java" } },
  go: { jdoodle: { language: "go", versionIndex: "4" }, onlinecompiler: { language: "go", fileName: "main.go" } },
  rust: { jdoodle: { language: "rust", versionIndex: "4" }, onlinecompiler: { language: "rust", fileName: "main.rs" } },
  cpp: { jdoodle: { language: "cpp17", versionIndex: "1" }, onlinecompiler: { language: "c++", fileName: "main.cpp" } },
  csharp: { jdoodle: { language: "csharp", versionIndex: "4" }, onlinecompiler: { language: "csharp", fileName: "Program.cs" } },
  ruby: { jdoodle: { language: "ruby", versionIndex: "4" }, onlinecompiler: { language: "ruby", fileName: "main.rb" } },
  swift: { jdoodle: { language: "swift", versionIndex: "3" }, onlinecompiler: { language: "swift", fileName: "main.swift" } },
};

export function isSupportedLanguage(id: unknown): id is string {
  return typeof id === "string" && Object.prototype.hasOwnProperty.call(EXECUTION_LANGUAGES, id);
}
