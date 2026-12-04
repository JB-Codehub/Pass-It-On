import Link from "next/link";
import Image from "next/image";
const links = [
  ["Home", "/reference/home"],
  ["Marketplace", "/reference/marketplace"],
  ["Sell", "/reference/sell"],
  ["Admin", "/reference/admin"],
];
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <a className="skip" href="#content">
        Skip to content
      </a>
      <header>
        <Link href="/reference/home" className="brand">
          <Image
            src="/assets/brand/brand-mark.webp"
            alt=""
            width={46}
            height={46}
          />
          Pass It On
        </Link>
        <nav aria-label="Main">
          {links.map(([name, url]) => (
            <Link key={url} href={url}>
              {name}
            </Link>
          ))}
        </nav>
        <span className="scope">Garden Heights · Demo</span>
      </header>
      <main id="content">{children}</main>
    </>
  );
}
