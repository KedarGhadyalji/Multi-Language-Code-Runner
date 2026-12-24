import type { Metadata } from "next";
import { Archivo, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";
import { ClerkProvider, ClerkLoading, ClerkLoaded } from "@clerk/nextjs";
import ConvexClientProvider from "@/components/providers/ConvexClientProvider";
import Footer from "@/components/Footer";
import PageTransition from "@/components/PageTransition";

// Archivo is a variable font with a width axis; the display class in globals.css widens it.
const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin"],
  axes: ["wdth"],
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
  return (
    <html
      suppressHydrationWarning
      lang="en"
      className={`${archivo.variable} ${plexMono.variable} antialiased`}
    >
      <body className="min-h-screen bg-bench text-ink flex flex-col">
        <ClerkProvider>
          <ConvexClientProvider>
            <ClerkLoading>
              <div
                role="status"
                className="flex-1 min-h-screen grid place-items-center text-sm text-muted"
              >
                Loading...
              </div>
            </ClerkLoading>

            <ClerkLoaded>
              <main className="flex-1 flex flex-col w-full">
                <PageTransition>{children}</PageTransition>
              </main>
            </ClerkLoaded>
          </ConvexClientProvider>
        </ClerkProvider>
        <Footer />
      </body>
    </html>
  );
}
