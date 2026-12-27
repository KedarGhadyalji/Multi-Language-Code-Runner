// @vitest-environment jsdom
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";

vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: ReactNode }) => (
    <a href={href} {...rest}>{children}</a>
  ),
}));
vi.mock("next/image", () => ({
  // eslint-disable-next-line @next/next/no-img-element
  default: ({ alt, src }: { alt: string; src: string }) => <img alt={alt} src={src} />,
}));
vi.mock("@clerk/nextjs", () => ({ SignIn: () => null }));
vi.mock("../../src/components/ModeToggle", () => ({ default: () => null }));
vi.mock("../../src/hooks/useColorMode", () => ({ useColorMode: () => "light" }));

import PrivacyPage from "../../src/app/privacy/page";
import TermsPage from "../../src/app/terms/page";
import SignInPage from "../../src/app/(auth)/sign-in/[[...sign-in]]/page";

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
});

describe("privacy and terms", () => {
  it("says who runs the code and that their copy outlives ours", () => {
    const { container } = render(<PrivacyPage />);
    expect(container.textContent).toContain("OnlineCompiler.io");
    expect(container.textContent).toContain("365 days");
    expect(container.textContent).toContain("Vercel hosts this site");
    expect(container.textContent).toContain("does not delete that copy");
  });

  it("shows the contact address when one is set", () => {
    vi.stubEnv("NEXT_PUBLIC_PRIVACY_EMAIL", "privacy@example.com");
    render(<PrivacyPage />);
    expect(screen.getByRole("link", { name: "privacy@example.com" }).getAttribute("href")).toBe(
      "mailto:privacy@example.com",
    );
  });

  it("falls back to GitHub and warns that it is public", () => {
    vi.stubEnv("NEXT_PUBLIC_PRIVACY_EMAIL", "");
    const { container } = render(<PrivacyPage />);
    expect(container.textContent).toContain("Issues are public");
  });

  it("states the age rule in the terms", () => {
    const { container } = render(<TermsPage />);
    expect(container.textContent).toContain("18 or older");
  });

  it("links both pages before someone signs up", () => {
    render(<SignInPage />);
    expect(screen.getByRole("link", { name: "Terms" }).getAttribute("href")).toBe("/terms");
    expect(screen.getByRole("link", { name: "Privacy page" }).getAttribute("href")).toBe("/privacy");
  });
});
