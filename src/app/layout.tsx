import type { Metadata } from "next";
import { Archivo, Fraunces, IBM_Plex_Mono } from "next/font/google";
import Script from "next/script";
import { preconnect } from "react-dom";
import "./globals.css";
import { ClerkProvider } from "@clerk/nextjs";
import ConvexClientProvider from "@/components/providers/ConvexClientProvider";
import Footer from "@/components/Footer";
import PageTransition from "@/components/PageTransition";

const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin"],
  display: "swap",
});

// Fraunces is the headline face; it is a variable font with an optical-size axis.
const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  axes: ["opsz"],
  display: "swap",
});

const plexMono = IBM_Plex_Mono({
  variable: "--font-plex-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Multi-Language Code Runner - Interactive Online Code Editor",
  description:
    "Write code in the browser and run it in JavaScript, TypeScript, Python, Java, Go, Rust, C++, C#, Ruby or Swift. Sign-in required.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // The code editor (Monaco) is downloaded from this CDN; opening the connection early saves time.
  preconnect("https://cdn.jsdelivr.net");

  return (
    <html
      suppressHydrationWarning
      lang="en"
      className={`${archivo.variable} ${fraunces.variable} ${plexMono.variable} antialiased`}
    >
        {/* Some browser extensions add attributes to <body> before React loads. This only silences that mismatch, not ones further down. */}
        <body suppressHydrationWarning className="min-h-screen bg-bench text-ink flex flex-col">
        {/* Applies the saved light/dark choice before the first paint, so the page never flashes. */}
        <Script id="color-mode" strategy="beforeInteractive">
          {`try{if(localStorage.getItem("color-mode")==="dark")document.documentElement.dataset.mode="dark"}catch(e){}`}
        </Script>
        <ClerkProvider>
          <ConvexClientProvider>
            <main className="flex-1 flex flex-col w-full">
              <PageTransition>{children}</PageTransition>
            </main>
          </ConvexClientProvider>
        </ClerkProvider>
        <Footer />
      </body>
    </html>
  );
}
