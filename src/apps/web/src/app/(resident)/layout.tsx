import Image from "next/image";
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <a className="skip" href="#content">
        Skip to content
      </a>
      <header>
        <span className="brand">
          <Image
            alt=""
            src="/assets/brand/brand-mark.webp"
            width={46}
            height={46}
          />
          Pass It On
        </span>
      </header>
      <main id="content">
        <section className="composer">{children}</section>
      </main>
    </>
  );
}
