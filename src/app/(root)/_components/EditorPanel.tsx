"use client";
import { useCodeEditorStore } from "@/store/useCodeEditorStore";
import { useEffect } from "react";
import { defineMonacoThemes } from "../_constants";
import { LANGUAGES } from "@/lib/languages";
import { Editor } from "@monaco-editor/react";
import { Minus, Plus, RotateCcw } from "lucide-react";
import { useClerk } from "@clerk/nextjs";
import useMounted from "@/hooks/useMounted";
import LanguageSelector from "./LanguageSelector";
import ThemeSelector from "./ThemeSelector";
import RunButton from "./RunButton";

function EditorPanel() {
  const clerk = useClerk();
  const { language, theme, fontSize, editor, setFontSize, setEditor } =
    useCodeEditorStore();

  const mounted = useMounted();

  useEffect(() => {
    const savedCode = localStorage.getItem(`editor-code-${language}`);
    const newCode = savedCode || LANGUAGES[language].defaultCode;
    if (editor) editor.setValue(newCode);
  }, [language, editor]);

  useEffect(() => {
    const savedFontSize = localStorage.getItem("editor-font-size");
    if (savedFontSize) setFontSize(parseInt(savedFontSize));
  }, [setFontSize]);

  const handleRefresh = () => {
    const defaultCode = LANGUAGES[language].defaultCode;
    if (editor) editor.setValue(defaultCode);
    localStorage.removeItem(`editor-code-${language}`);
  };

  const handleEditorChange = (value: string | undefined) => {
    if (value) localStorage.setItem(`editor-code-${language}`, value);
  };

  const handleFontSizeChange = (newSize: number) => {
    const size = Math.min(Math.max(newSize, 12), 24);
    setFontSize(size);
    localStorage.setItem("editor-font-size", size.toString());
  };

  if (!mounted) return null;

  // Monaco needs a real font-family string, so read it from the CSS variable next/font sets.
  const monoFont =
    getComputedStyle(document.documentElement).getPropertyValue("--font-plex-mono").trim() ||
    "monospace";

  return (
    <section
      aria-labelledby="editor-heading"
      className="flex min-w-0 flex-col rounded border border-line bg-surface"
    >
      <h2 id="editor-heading" className="sr-only">
        Code editor
      </h2>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line p-4">
        <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:gap-4">
          <LanguageSelector />
          <ThemeSelector />
        </div>

        <div className="flex w-full items-center justify-between gap-4 sm:w-auto sm:flex-1">
          <div className="flex items-center gap-1" role="group" aria-label="Font size">
            <button
              onClick={() => handleFontSizeChange(fontSize - 1)}
              disabled={fontSize <= 12}
              aria-label="Decrease font size"
              className="btn btn-secondary px-3"
            >
              <Minus className="size-4" aria-hidden="true" />
            </button>
            <span className="w-10 text-center font-mono text-sm text-ink" aria-live="polite">
              {fontSize}
            </span>
            <button
              onClick={() => handleFontSizeChange(fontSize + 1)}
              disabled={fontSize >= 24}
              aria-label="Increase font size"
              className="btn btn-secondary px-3"
            >
              <Plus className="size-4" aria-hidden="true" />
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleRefresh}
              aria-label="Reset to default code"
              className="btn btn-secondary"
            >
              <RotateCcw className="size-4" aria-hidden="true" />
              <span className="hidden sm:inline">Reset</span>
            </button>
            <RunButton />
          </div>
        </div>
      </div>

      <div className="min-h-0 flex-1">
        {clerk.loaded ? (
          <Editor
            height="600px"
            language={LANGUAGES[language].monacoLanguage}
            onChange={handleEditorChange}
            theme={theme}
            beforeMount={defineMonacoThemes}
            onMount={(editor) => setEditor(editor)}
            loading={<p className="p-4 text-sm text-muted">Loading the editor...</p>}
            options={{
              minimap: { enabled: false },
              fontSize,
              automaticLayout: true,
              scrollBeyondLastLine: false,
              padding: { top: 16, bottom: 16 },
              renderWhitespace: "selection",
              fontFamily: monoFont,
              fontLigatures: false,
              cursorBlinking: "solid",
              smoothScrolling: false,
              contextmenu: true,
              renderLineHighlight: "line",
              lineHeight: 1.6,
              scrollbar: {
                verticalScrollbarSize: 8,
                horizontalScrollbarSize: 8,
              },
            }}
          />
        ) : (
          <p className="p-4 text-sm text-muted">Loading the editor...</p>
        )}
      </div>
    </section>
  );
}
export default EditorPanel;
