import type { Metadata } from "next";
import HistoryClient from "./_components/HistoryClient";

export const metadata: Metadata = {
  title: "Run history - PixelJar",
  description: "Your past code runs.",
};

export default function HistoryPage() {
  return <HistoryClient />;
}
