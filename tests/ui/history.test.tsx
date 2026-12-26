// @vitest-environment jsdom
import type { ReactNode } from "react";
import { getFunctionName, type FunctionReference } from "convex/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { strFromU8, unzipSync } from "fflate";

// The page talks to Convex, Next.js navigation and Monaco. Those are replaced with simple stand-ins
// so the tests exercise the app's own screens: what shows while loading, empty, signed out or
// failing, and what the buttons do.
interface Row {
  _id: string;
  _creationTime: number;
  language: string;
  failed: boolean;
  codePreview: string;
  codeChars: number;
}
interface Detail {
  _id: string;
  _creationTime: number;
  language: string;
  code: string;
  output?: string;
  error?: string;
}
type Paged = { results: Row[]; status: string; loadMore: ReturnType<typeof vi.fn> };

const auth = { isLoading: false, isAuthenticated: true };
let paged: Paged;
let detail: Detail | null | undefined;
let pagedThrows = false;
let status: { count: number; full: boolean };
const convexQuery = vi.fn();
const download = vi.fn();
const deleteMut = vi.fn();
const push = vi.fn();

vi.mock("convex/react", () => ({
  useConvexAuth: () => auth,
  usePaginatedQuery: () => {
    if (pagedThrows) throw new Error("convex failed");
    return paged;
  },
  useQuery: (ref: FunctionReference<"query">) =>
    getFunctionName(ref) === "codeExecutions:historyStatus" ? status : detail,
  useConvex: () => ({ query: convexQuery }),
  useMutation: () => deleteMut,
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: ReactNode }) => (
    <a href={href} {...rest}>{children}</a>
  ),
}));
vi.mock("next/image", () => ({
  // A plain img is enough for a test stand-in; the real component does image optimisation.
  // eslint-disable-next-line @next/next/no-img-element
  default: ({ alt, src }: { alt: string; src: string }) => <img alt={alt} src={src} />,
}));
vi.mock("@monaco-editor/react", () => ({ Editor: () => null, loader: { config: vi.fn() } }));

vi.mock("../../src/lib/runExport", async (original) => ({
  ...(await original<typeof import("../../src/lib/runExport")>()),
  downloadFile: (...args: unknown[]) => download(...args),
}));

import HistoryClient from "../../src/app/(root)/history/_components/HistoryClient";
import { useCodeEditorStore } from "../../src/store/useCodeEditorStore";

const row = (id: string, over: Partial<Row> = {}): Row => ({
  _id: id,
  _creationTime: 1_700_000_000_000,
  language: "python",
  failed: false,
  codePreview: "print('hi')",
  codeChars: 11,
  ...over,
});
const done = (rows: Row[], status = "Exhausted"): Paged => ({ results: rows, status, loadMore: vi.fn() });

beforeEach(() => {
  localStorage.clear();
  auth.isLoading = false;
  auth.isAuthenticated = true;
  pagedThrows = false;
  status = { count: 0, full: false };
  convexQuery.mockReset();
  download.mockReset();
  paged = done([]);
  detail = undefined;
  deleteMut.mockReset();
  push.mockReset();
});
afterEach(cleanup);

describe("history page", () => {
  it("shows a skeleton while sign-in state loads", () => {
    auth.isLoading = true;
    render(<HistoryClient />);
    expect(screen.getByLabelText("Loading your history")).toBeTruthy();
  });

  it("asks signed-out visitors to sign in", () => {
    auth.isAuthenticated = false;
    render(<HistoryClient />);
    expect(screen.getByText("Sign in to see your history")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Sign in" }).getAttribute("href")).toBe("/sign-in");
  });

  it("shows a skeleton on the first page load and an empty state with no runs", () => {
    paged = done([], "LoadingFirstPage");
    const { unmount } = render(<HistoryClient />);
    expect(screen.getByLabelText("Loading your history")).toBeTruthy();
    unmount();
    paged = done([]);
    render(<HistoryClient />);
    expect(screen.getByText("No runs yet")).toBeTruthy();
  });

  it("lists runs with their status and a Load more button", () => {
    paged = done([row("a"), row("b", { failed: true, language: "go", codePreview: "package main" })], "CanLoadMore");
    render(<HistoryClient />);
    expect(screen.getByText("Python")).toBeTruthy();
    expect(screen.getByText("Failed")).toBeTruthy();
    expect(screen.getByText("Succeeded")).toBeTruthy();
    fireEvent.click(screen.getByText("Load more"));
    expect(paged.loadMore).toHaveBeenCalledWith(20);
  });

  it("shows the output of a selected run", () => {
    paged = done([row("a")]);
    detail = { _id: "a", _creationTime: 1_700_000_000_000, language: "python", code: "print('hi')", output: "hi\n" };
    render(<HistoryClient />);
    fireEvent.click(screen.getByText("Python"));
    expect(screen.getByText("Output")).toBeTruthy();
    expect(screen.getByText(/^hi/, { selector: "pre" })).toBeTruthy();
  });

  it("shows the error text of a failed run", () => {
    paged = done([row("a", { failed: true })]);
    detail = { _id: "a", _creationTime: 1, language: "python", code: "x", error: "Traceback boom" };
    render(<HistoryClient />);
    fireEvent.click(screen.getByText("Python"));
    expect(screen.getByText("Traceback boom")).toBeTruthy();
    expect(screen.getAllByText("Failed").length).toBeGreaterThan(0);
  });

  it("opens a run in the editor: saves the code, switches language, goes home", () => {
    paged = done([row("a", { language: "go" })]);
    detail = { _id: "a", _creationTime: 1, language: "go", code: "package main", output: "ok" };
    render(<HistoryClient />);
    fireEvent.click(screen.getByText("Go"));
    fireEvent.click(screen.getByText("Open in editor"));
    expect(localStorage.getItem("editor-code-go")).toBe("package main");
    expect(localStorage.getItem("editor-language")).toBe("go");
    expect(useCodeEditorStore.getState().language).toBe("go");
    expect(push).toHaveBeenCalledWith("/");
  });

  it("disables Open in editor for a language the editor does not have", () => {
    paged = done([row("a", { language: "fortran" })]);
    detail = { _id: "a", _creationTime: 1, language: "fortran", code: "x", output: "o" };
    render(<HistoryClient />);
    fireEvent.click(screen.getByText("fortran"));
    const button = screen.getByText("Open in editor").closest("button")!;
    expect(button.disabled).toBe(true);
    fireEvent.click(button);
    expect(push).not.toHaveBeenCalled();
    expect(localStorage.getItem("editor-code-fortran")).toBeNull();
  });

  it("asks before deleting, then deletes and returns to the list", async () => {
    paged = done([row("a")]);
    detail = { _id: "a", _creationTime: 1, language: "python", code: "x", output: "o" };
    deleteMut.mockResolvedValue(undefined);
    render(<HistoryClient />);
    fireEvent.click(screen.getByText("Python"));
    fireEvent.click(screen.getByText("Delete"));
    expect(deleteMut).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText("Delete run"));
    await waitFor(() => expect(deleteMut).toHaveBeenCalledWith({ id: "a" }));
    await waitFor(() => expect(screen.getByText("Select a run to see its code and output.")).toBeTruthy());
  });

  it("keeps the run when you cancel, and shows an error when the delete fails", async () => {
    paged = done([row("a")]);
    detail = { _id: "a", _creationTime: 1, language: "python", code: "x", output: "o" };
    deleteMut.mockRejectedValue(new Error("nope"));
    render(<HistoryClient />);
    fireEvent.click(screen.getByText("Python"));
    fireEvent.click(screen.getByText("Delete"));
    fireEvent.click(screen.getByText("Cancel"));
    expect(screen.queryByText("Delete run")).toBeNull();
    fireEvent.click(screen.getByText("Delete"));
    fireEvent.click(screen.getByText("Delete run"));
    await waitFor(() => expect(screen.getByText("Couldn't delete this run. Please try again.")).toBeTruthy());
    expect(screen.getByText("Delete run")).toBeTruthy();
  });

  it("explains when a run was deleted somewhere else", () => {
    paged = done([row("a")]);
    detail = null;
    render(<HistoryClient />);
    fireEvent.click(screen.getByText("Python"));
    expect(screen.getByText("This run no longer exists.")).toBeTruthy();
  });

  it("shows a friendly message instead of a blank page when loading fails", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    pagedThrows = true;
    render(<HistoryClient />);
    expect(screen.getByRole("alert").textContent).toContain("couldn't load your history");
  });

  it("the editor store refuses unknown languages and leaves saved code alone", () => {
    expect(useCodeEditorStore.getState().openSaved("fortran", "x")).toBe(false);
    expect(localStorage.getItem("editor-code-fortran")).toBeNull();
    expect(localStorage.getItem("editor-language")).toBeNull();
  });
});

describe("downloads and the full-history warning", () => {
  const run: Detail = { _id: "r1", _creationTime: 1_700_000_000_000, language: "python", code: "print(1)", output: "1" };

  it("warns only when the history is full", () => {
    paged = done([row("r1")]);
    const { unmount } = render(<HistoryClient />);
    expect(screen.queryByRole("alert")).toBeNull();
    unmount();
    status = { count: 50, full: true };
    render(<HistoryClient />);
    expect(screen.getByRole("alert").textContent).toContain("50 of 50");
  });

  it("downloads one run as a text file", () => {
    paged = done([row("r1")]);
    detail = run;
    render(<HistoryClient />);
    fireEvent.click(screen.getByRole("button", { name: /print/ }));
    fireEvent.click(screen.getByRole("button", { name: "Download .txt" }));
    const [name, text] = download.mock.calls[0] as [string, string];
    expect(name).toMatch(/^\d{4}-\d{2}-\d{2}_\d{2}-\d{2}-\d{2}_python\.txt$/);
    expect(text).toContain("print(1)");
  });

  it("downloads every page of runs as one zip, keeping same-second runs apart", async () => {
    paged = done([row("r1")]);
    convexQuery.mockImplementation(async (ref: FunctionReference<"query">, args: { paginationOpts?: { cursor: string | null }; id?: string }) => {
      if (getFunctionName(ref) === "codeExecutions:getMine") return { ...run, code: `code ${args.id}` };
      const first = args.paginationOpts?.cursor === null;
      return { page: [{ _id: first ? "a" : "b" }], isDone: !first, continueCursor: "next" };
    });
    render(<HistoryClient />);
    fireEvent.click(screen.getByRole("button", { name: "Download all (.zip)" }));
    await waitFor(() => expect(download).toHaveBeenCalled());
    const files = unzipSync(download.mock.calls[0][1] as Uint8Array);
    expect(Object.keys(files)).toHaveLength(2);
    expect(Object.values(files).map((f) => strFromU8(f)).join()).toContain("code b");
  });
});
