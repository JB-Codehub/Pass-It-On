import type { Metadata, Viewport } from "next";
import { DM_Sans, Fraunces, Manrope } from "next/font/google";
import "./globals.css";
import "./portal.css";
import "./storefront.css";

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
  weight: ["500", "600", "700", "800"],
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
  weight: ["400", "500", "600", "700"],
});

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-serif",
  display: "swap",
  style: ["normal", "italic"],
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  title: "Pass It On · Good Things Come Around",
  description:
    "A private residential community marketplace for Dubai and UAE residents. Buy, sell, share, discover local offers and arrange trusted neighbourhood services.",
  robots: { index: false, follow: false },
  referrer: "no-referrer" as const,
  manifest: "/manifest.webmanifest",
  icons: { apple: "/apple-touch-icon.png" },
};

export const viewport: Viewport = { themeColor: "#1E4620" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${manrope.variable} ${dmSans.variable} ${fraunces.variable}`}
    >
      <body className="bg-[#FAF8F0] text-[#202D27] antialiased selection:bg-[#214E3A] selection:text-[#FAF8F0]">
        {children}
      </body>
    </html>
  );
}
