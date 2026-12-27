// @vitest-environment jsdom
import fs from "node:fs";
import path from "node:path";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";

vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: ReactNode }) => (
    <a href={href} {...rest}>{children}</a>
  ),
}));
vi.mock("next/image", () => ({ default: () => null }));

import SignupsClosedToast from "../../src/components/SignupsClosedToast";
import Landing from "../../src/app/(root)/_components/Landing";
import DemoPage from "../../src/app/demo/page";
import { SIGNUPS_CLOSED_MESSAGE, SIGNUPS_OPEN } from "../../src/lib/signups";

afterEach(cleanup);

describe("closed sign-ups and the demo", () => {
  it("says new users are not accepted, points to the demo and can be closed", () => {
    render(<SignupsClosedToast />);
    expect(screen.getByRole("status").textContent).toContain(SIGNUPS_CLOSED_MESSAGE);
    expect(screen.getByRole("link", { name: "Watch the demo" }).getAttribute("href")).toBe("/demo");
    fireEvent.click(screen.getByRole("button", { name: "Close this message" }));
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("links the demo from the landing page and only offers accounts when they can be made", () => {
    const { container } = render(<Landing />);
    expect(screen.getByRole("link", { name: "Watch the demo" }).getAttribute("href")).toBe("/demo");
    expect(container.textContent?.includes("Create an account")).toBe(SIGNUPS_OPEN);
    expect(container.textContent).not.toContain("-mt-2");
  });

  it("has the video and its picture in place", () => {
    const { container } = render(<DemoPage />);
    const files = [
      container.querySelector("source")?.getAttribute("src"),
      container.querySelector("video")?.getAttribute("poster"),
    ];
    for (const file of files) {
      expect(fs.existsSync(path.resolve(import.meta.dirname, "../../public", `.${file}`))).toBe(true);
    }
  });
});
