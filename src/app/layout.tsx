import type { Metadata } from "next";
import localFont from "next/font/local";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { Nav } from "@/components/nav";
import "./globals.css";

const ibmPlexMono = localFont({
  variable: "--font-ibm-plex-mono",
  src: [
    { path: "../../public/fonts/ibm-plex-mono-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "../../public/fonts/ibm-plex-mono-latin-500-normal.woff2", weight: "500", style: "normal" },
    { path: "../../public/fonts/ibm-plex-mono-latin-600-normal.woff2", weight: "600", style: "normal" },
  ],
});

const fraunces = localFont({
  variable: "--font-fraunces",
  src: [
    { path: "../../public/fonts/fraunces-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "../../public/fonts/fraunces-latin-600-normal.woff2", weight: "600", style: "normal" },
    { path: "../../public/fonts/fraunces-latin-700-normal.woff2", weight: "700", style: "normal" },
  ],
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://formbook-nine.vercel.app';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "Formbook",
  description: "A potter's studio journal — document, reproduce, and share your ceramic forms",
  openGraph: {
    title: "Formbook",
    description: "A potter's studio journal — document, reproduce, and share your ceramic forms",
    type: "website",
    siteName: "Formbook",
    url: siteUrl,
  },
  twitter: {
    card: "summary",
    title: "Formbook",
    description: "A potter's studio journal — document, reproduce, and share your ceramic forms",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${ibmPlexMono.variable} ${fraunces.variable} h-full`}
    >
      <body className="min-h-full flex flex-col">
        <Nav />
        <div className="flex-1 flex flex-col">{children}</div>
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
