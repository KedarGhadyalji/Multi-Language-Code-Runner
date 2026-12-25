import { CodeEditorState } from "./../types/index";
import { isSupportedLanguage } from "@/lib/languages";
import { create } from "zustand";
import { Monaco } from "@monaco-editor/react";
import { THEMES } from "@/app/(root)/_constants";

const getInitialState = () => {
  if (typeof window === "undefined") {
    return {
      language: "javascript",
      fontSize: 16,
      theme: "ink",
    };
  }

  const savedLanguage = localStorage.getItem("editor-language") || "javascript";
  // A saved theme that no longer exists (for example the old "workshop") falls back to Ink.
  const storedTheme = localStorage.getItem("editor-theme");
  const savedTheme = THEMES.some((t) => t.id === storedTheme) ? storedTheme! : "ink";
  const savedFontSize = localStorage.getItem("editor-font-size") || 16;

  return {
    language: savedLanguage,
    theme: savedTheme,
    fontSize: Number(savedFontSize),
  };
};

export const useCodeEditorStore = create<CodeEditorState>((set, get) => {
  const initialState = getInitialState();

  return {
    ...initialState,
    output: "",
    isRunning: false,
    error: null,
    editor: null,
    executionResult: null,

    getCode: () => get().editor?.getValue() || "",

    setEditor: (editor: Monaco) => {
      const savedCode = localStorage.getItem(`editor-code-${get().language}`);
      if (savedCode) editor.setValue(savedCode);

      set({ editor });
    },

    setTheme: (theme: string) => {
      localStorage.setItem("editor-theme", theme);
      set({ theme });
    },

    setFontSize: (fontSize: number) => {
      localStorage.setItem("editor-font-size", fontSize.toString());
      set({ fontSize });
    },

    // Load code from the history page. Returns false for a language the editor doesn't know.
    // The editor reference is cleared because its Monaco instance is gone once you leave "/";
    // the editor sets itself up again with this code when the home page mounts.
    openSaved: (language: string, code: string) => {
      if (!isSupportedLanguage(language)) return false;
      localStorage.setItem("editor-language", language);
      localStorage.setItem(`editor-code-${language}`, code);
      set({ language, output: "", error: null, executionResult: null, editor: null });
      return true;
    },

    setLanguage: (language: string) => {
      const currentCode = get().editor?.getValue();
      if (currentCode) {
        localStorage.setItem(`editor-code-${get().language}`, currentCode);
      }

      localStorage.setItem("editor-language", language);

      set({
        language,
        output: "",
        error: null,
      });
    },

    runCode: async () => {
      const { language, getCode } = get();
      const code = getCode();

      if (!code) {
        set({ error: "Please enter some code" });
        return;
      }

      set({ isRunning: true, error: null, output: "" });

      try {
        const response = await fetch("/api/execute", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            language,
            files: [{ content: code }],
          }),
        });

        const data = await response.json();

        if (data.message) {
          set({
            error: data.message,
            executionResult: { code, output: "", error: data.message },
          });
          return;
        }

        if (data.run && data.run.code !== 0) {
          const error = data.run.stderr || data.run.output;
          set({
            error,
            executionResult: {
              code,
              output: "",
              error,
            },
          });
          return;
        }

        const output = data.run?.output || "";

        set({
          output: output.trim(),
          error: null,
          executionResult: {
            code,
            output: output.trim(),
            error: null,
          },
        });
      } catch (error) {
        set({
          error: "Error running code",
          executionResult: {
            code,
            output: "",
            error: error instanceof Error ? error.message : "Error running code",
          },
        });
      } finally {
        set({ isRunning: false });
      }
    },
  };
});
