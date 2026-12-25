import { Monaco } from "@monaco-editor/react";
import { Theme } from "../../../types";

export const THEMES: Theme[] = [
  { id: "ink", label: "Ink", color: "#1d1b18" },
  { id: "paper", label: "Paper", color: "#fffdf8" },
  { id: "vs-dark", label: "VS Dark", color: "#1e1e1e" },
  { id: "vs-light", label: "VS Light", color: "#ffffff" },
  { id: "github-dark", label: "GitHub Dark", color: "#0d1117" },
  { id: "monokai", label: "Monokai", color: "#272822" },
  { id: "solarized-dark", label: "Solarized Dark", color: "#002b36" },
];

const THEME_DEFINITIONS = {
  ink: {
    base: "vs-dark",
    inherit: true,
    rules: [
      { token: "comment", foreground: "a0988a" },
      { token: "string", foreground: "9bcf8a" },
      { token: "keyword", foreground: "ff6a52" },
      { token: "number", foreground: "f0b27a" },
      { token: "type", foreground: "8cc8c2" },
      { token: "class", foreground: "8cc8c2" },
      { token: "function", foreground: "e3cf9a" },
      { token: "variable", foreground: "f1ebdd" },
      { token: "operator", foreground: "d2c9b8" },
    ],
    colors: {
      "editor.background": "#1d1b18",
      "editor.foreground": "#f1ebdd",
      "editor.lineHighlightBackground": "#27241f",
      "editorLineNumber.foreground": "#a0988a",
      "editorLineNumber.activeForeground": "#d2c9b8",
      "editorIndentGuide.background": "#322e28",
      "editor.selectionBackground": "#6a2f26",
      "editor.inactiveSelectionBackground": "#6a2f2666",
      "editorCursor.foreground": "#ff6a52",
    },
  },
  paper: {
    base: "vs",
    inherit: true,
    rules: [
      { token: "comment", foreground: "6b6354" },
      { token: "string", foreground: "2d6a2d" },
      { token: "keyword", foreground: "c4301b" },
      { token: "number", foreground: "9a4a12" },
      { token: "type", foreground: "1d5f63" },
      { token: "class", foreground: "1d5f63" },
      { token: "function", foreground: "6d4a0f" },
      { token: "variable", foreground: "1b1a17" },
      { token: "operator", foreground: "4a4437" },
    ],
    colors: {
      "editor.background": "#fffdf8",
      "editor.foreground": "#1b1a17",
      "editor.lineHighlightBackground": "#f6f1e7",
      "editorLineNumber.foreground": "#6b6354",
      "editorLineNumber.activeForeground": "#1b1a17",
      "editorIndentGuide.background": "#e4dccb",
      "editor.selectionBackground": "#f3c9c0",
      "editor.inactiveSelectionBackground": "#f3c9c066",
      "editorCursor.foreground": "#c4301b",
    },
  },
  "github-dark": {
    base: "vs-dark",
    inherit: true,
    rules: [
      { token: "comment", foreground: "6e7681" },
      { token: "string", foreground: "a5d6ff" },
      { token: "keyword", foreground: "ff7b72" },
      { token: "number", foreground: "79c0ff" },
      { token: "type", foreground: "ffa657" },
      { token: "class", foreground: "ffa657" },
      { token: "function", foreground: "d2a8ff" },
      { token: "variable", foreground: "ffa657" },
      { token: "operator", foreground: "ff7b72" },
    ],
    colors: {
      "editor.background": "#0d1117",
      "editor.foreground": "#c9d1d9",
      "editor.lineHighlightBackground": "#161b22",
      "editorLineNumber.foreground": "#6e7681",
      "editorIndentGuide.background": "#21262d",
      "editor.selectionBackground": "#264f78",
      "editor.inactiveSelectionBackground": "#264f7855",
    },
  },
  monokai: {
    base: "vs-dark",
    inherit: true,
    rules: [
      { token: "comment", foreground: "75715E" },
      { token: "string", foreground: "E6DB74" },
      { token: "keyword", foreground: "F92672" },
      { token: "number", foreground: "AE81FF" },
      { token: "type", foreground: "66D9EF" },
      { token: "class", foreground: "A6E22E" },
      { token: "function", foreground: "A6E22E" },
      { token: "variable", foreground: "F8F8F2" },
      { token: "operator", foreground: "F92672" },
    ],
    colors: {
      "editor.background": "#272822",
      "editor.foreground": "#F8F8F2",
      "editorLineNumber.foreground": "#75715E",
      "editor.selectionBackground": "#49483E",
      "editor.lineHighlightBackground": "#3E3D32",
      "editorCursor.foreground": "#F8F8F2",
      "editor.selectionHighlightBackground": "#49483E",
    },
  },
  "solarized-dark": {
    base: "vs-dark",
    inherit: true,
    rules: [
      { token: "comment", foreground: "586e75" },
      { token: "string", foreground: "2aa198" },
      { token: "keyword", foreground: "859900" },
      { token: "number", foreground: "d33682" },
      { token: "type", foreground: "b58900" },
      { token: "class", foreground: "b58900" },
      { token: "function", foreground: "268bd2" },
      { token: "variable", foreground: "b58900" },
      { token: "operator", foreground: "859900" },
    ],
    colors: {
      "editor.background": "#002b36",
      "editor.foreground": "#839496",
      "editorLineNumber.foreground": "#586e75",
      "editor.selectionBackground": "#073642",
      "editor.lineHighlightBackground": "#073642",
      "editorCursor.foreground": "#839496",
      "editor.selectionHighlightBackground": "#073642",
    },
  },
};

// Helper function to define themes in Monaco
export const defineMonacoThemes = (monaco: Monaco) => {
  Object.entries(THEME_DEFINITIONS).forEach(([themeName, themeData]) => {
    monaco.editor.defineTheme(themeName, {
      base: themeData.base,
      inherit: themeData.inherit,
      rules: themeData.rules.map((rule) => ({
        ...rule,
        foreground: rule.foreground,
      })),
      colors: themeData.colors,
    });
  });
};
