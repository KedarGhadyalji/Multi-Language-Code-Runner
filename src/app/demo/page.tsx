import type { Metadata } from "next";
import PageShell from "@/components/PageShell";

export const metadata: Metadata = {
  title: "Demo - Multi-Language Code Runner",
  description: "A short video of writing, running and looking back at code.",
};

export default function DemoPage() {
  return (
    <PageShell title="See it working" backLabel="Back to the app">
      <figure className="max-w-4xl">
        <video
          className="panel aspect-video w-full"
          controls
          playsInline
          preload="metadata"
          poster="/demo-poster.jpg"
          aria-label="Demo of Multi-Language Code Runner. It has no sound; captions are part of the picture."
        >
          <source src="/demo.mp4" type="video/mp4" />
          Your browser cannot play this video. <a href="/demo.mp4">Download it instead.</a>
        </video>
        <figcaption className="mt-4 leading-7 text-muted">
          No sound. It shows running JavaScript and Python, reading an error, reopening a run from
          the history, the profile page and dark mode. It was recorded on a test copy with a sample
          account and sample data, without the real execution service.
        </figcaption>
      </figure>
    </PageShell>
  );
}
