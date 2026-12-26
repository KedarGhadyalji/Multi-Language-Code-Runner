// @vitest-environment jsdom
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";

const auth = { isLoading: false, isAuthenticated: true };
let stats: unknown;
const update = vi.fn();
const signOut = vi.fn();

vi.mock("convex/react", () => ({ useConvexAuth: () => auth, useQuery: () => stats }));
vi.mock("@clerk/nextjs", () => ({
  useClerk: () => ({ signOut, openUserProfile: vi.fn() }),
  useUser: () => ({
    user: {
      firstName: "Ada", lastName: "Lovelace", fullName: "Ada Lovelace", imageUrl: "/a.png",
      createdAt: new Date("2026-01-05"), primaryEmailAddress: { emailAddress: "ada@example.com" }, update,
    },
  }),
}));
vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: ReactNode }) => (
    <a href={href} {...rest}>{children}</a>
  ),
}));
vi.mock("next/image", () => ({
  // eslint-disable-next-line @next/next/no-img-element
  default: ({ alt, src }: { alt: string; src: string }) => <img alt={alt} src={src} />,
}));

import ProfileClient from "../../src/app/(root)/profile/_components/ProfileClient";

const sample = (over: object = {}) => ({
  runs: 4, failed: 1, lastRunAt: 1_700_000_000_000,
  languages: [{ id: "python", count: 3 }, { id: "go", count: 1 }],
  today: { used: 2, limit: 10, resetsAt: Date.now() + 60_000 },
  ...over,
});

beforeEach(() => {
  auth.isAuthenticated = true;
  stats = sample();
  update.mockReset();
  signOut.mockReset();
});
afterEach(cleanup);

describe("profile page", () => {
  it("asks signed-out visitors to sign in", () => {
    auth.isAuthenticated = false;
    render(<ProfileClient />);
    expect(screen.getByText("Sign in to see your profile")).toBeTruthy();
    expect(screen.queryByText("ada@example.com")).toBeNull();
  });

  it("shows the account and the run numbers", () => {
    render(<ProfileClient />);
    expect(screen.getByText("Ada Lovelace")).toBeTruthy();
    expect(screen.getByText(/To delete your account/)).toBeTruthy();
    expect(screen.getByText("ada@example.com")).toBeTruthy();
    expect(screen.getByText("75%")).toBeTruthy();
    expect(screen.getByText("2 of 10")).toBeTruthy();
    expect(screen.getByText("3 runs")).toBeTruthy();
  });

  it("ignores a usage counter from a day that has ended", () => {
    stats = sample({ today: { used: 9, limit: 10, resetsAt: 1 } });
    render(<ProfileClient />);
    expect(screen.getByText("0 of 10")).toBeTruthy();
  });

  it("saves a new name", async () => {
    update.mockResolvedValue(undefined);
    render(<ProfileClient />);
    fireEvent.click(screen.getByText("Edit name"));
    fireEvent.change(screen.getByLabelText("First name"), { target: { value: " Grace " } });
    fireEvent.click(screen.getByText("Save name"));
    await waitFor(() => expect(update).toHaveBeenCalledWith({ firstName: "Grace", lastName: "Lovelace" }));
    await waitFor(() => expect(screen.getByText("Edit name")).toBeTruthy());
  });

  it("keeps the form open and explains when saving fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    update.mockRejectedValue(new Error("nope"));
    render(<ProfileClient />);
    fireEvent.click(screen.getByText("Edit name"));
    fireEvent.click(screen.getByText("Save name"));
    await waitFor(() => expect(screen.getByRole("alert").textContent).toContain("Couldn't save your name"));
  });

  it("signs out to the home page", () => {
    render(<ProfileClient />);
    fireEvent.click(screen.getByText("Sign out"));
    expect(signOut).toHaveBeenCalledWith({ redirectUrl: "/" });
  });
});
