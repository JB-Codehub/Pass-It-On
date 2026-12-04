import "./globals.css";
import "./portal.css";
import "./storefront.css";
export const metadata = {
  title: "Pass It On · Community marketplace",
  robots: { index: false, follow: false },
  referrer: "no-referrer" as const,
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
