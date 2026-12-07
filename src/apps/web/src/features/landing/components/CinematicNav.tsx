"use client";

import { LandingSignIn, useLandingHash } from "../session";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { Menu, X, ArrowUpRight } from "lucide-react";

const NAV_LINKS = [
  { label: "Discover", href: "#discover" },
  { label: "Marketplace", href: "#marketplace" },
  { label: "Community", href: "#community" },
  { label: "Local offers", href: "#offers" },
  { label: "Services", href: "#services" },
  { label: "How it works", href: "#how-it-works" },
];

export function CinematicNav() {
  const currentSection = useLandingHash();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const triggerBtnRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  function followMobileSection(event: MouseEvent<HTMLAnchorElement>) {
    const id = event.currentTarget.hash.slice(1);
    dialogRef.current?.close();
    document.body.style.overflow = "";
    setMenuOpen(false);
    // Let the link update browser history, then align the section after the
    // modal has stopped trapping focus and the page can scroll again.
    requestAnimationFrame(() => {
      const section = document.getElementById(id);
      if (section && window.location.hash === "#" + id) {
        section.tabIndex = -1;
        section.focus({ preventScroll: true });
        section.scrollIntoView({ block: "start" });
      }
    });
  }

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 40);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (menuOpen) {
      document.body.style.overflow = "hidden";
      if (dialogRef.current && !dialogRef.current.open)
        dialogRef.current.showModal();
      closeBtnRef.current?.focus();
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 1280px)");
    const closeDesktopMenu = (event: MediaQueryListEvent) => {
      if (event.matches) setMenuOpen(false);
    };
    desktop.addEventListener("change", closeDesktopMenu);
    return () => desktop.removeEventListener("change", closeDesktopMenu);
  }, []);

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-40 transition-all duration-300 ${
          scrolled
            ? "bg-[#FAF8F0]/95 backdrop-blur-md border-b border-[#202D27]/10 py-3 shadow-sm"
            : "bg-[#FAF8F0] py-5"
        }`}
      >
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-6 px-5 sm:px-8 lg:px-12">
          <Link
            href="/"
            className="pio-focus flex shrink-0 items-center gap-2.5 text-[#202D27]"
            aria-label="Pass It On home"
          >
            <Image
              src="/assets/brand/brand-mark.webp"
              alt=""
              width={34}
              height={34}
              className="h-8 w-8 object-contain transition-transform duration-300 hover:scale-105"
              priority
            />
            <span className="pio-display text-lg font-bold tracking-tight text-[#214E3A]">
              Pass It On
            </span>
          </Link>

          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-7 xl:flex"
          >
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                aria-current={
                  item.href === (currentSection || "#discover")
                    ? "location"
                    : undefined
                }
                className="pio-focus text-sm font-medium text-[#202D27]/85 transition-colors hover:text-[#214E3A]"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="hidden shrink-0 items-center gap-3 xl:flex">
            <LandingSignIn className="pio-focus pio-btn rounded-full px-4 py-2 text-sm font-medium text-[#202D27] hover:bg-[#202D27]/5">
              Sign in
            </LandingSignIn>
            <a
              href="#onboarding"
              style={{ backgroundColor: "#214E3A", color: "#FAF8F0" }}
              className="pio-focus pio-btn inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-sm font-semibold"
            >
              Join community
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>

          <div className="xl:hidden">
            <button
              ref={triggerBtnRef}
              type="button"
              onClick={() => setMenuOpen(true)}
              style={{ backgroundColor: "transparent", color: "#202D27" }}
              className="pio-focus inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#202D27]/20"
              aria-label="Open navigation menu"
              aria-expanded={menuOpen}
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Full-Screen Menu */}
      {menuOpen && (
        <dialog
          ref={dialogRef}
          aria-label="Mobile navigation"
          onCancel={(event) => {
            event.preventDefault();
            setMenuOpen(false);
          }}
          className="fixed inset-0 m-0 flex h-dvh max-h-none w-full max-w-none flex-col justify-between overflow-y-auto overscroll-contain border-0 bg-[#214E3A] px-6 py-6 text-[#FAF8F0] xl:hidden"
        >
          <div className="flex items-center justify-between">
            <span className="pio-display text-lg font-bold">Pass It On</span>
            <button
              ref={closeBtnRef}
              type="button"
              onClick={() => {
                setMenuOpen(false);
                triggerBtnRef.current?.focus();
              }}
              className="pio-focus inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#FAF8F0]/25 text-[#FAF8F0]"
              aria-label="Close navigation menu"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          <nav
            aria-label="Mobile links"
            className="my-auto flex flex-col gap-3 py-6"
          >
            {NAV_LINKS.map((item, idx) => (
              <a
                key={item.href}
                href={item.href}
                aria-current={
                  item.href === (currentSection || "#discover")
                    ? "location"
                    : undefined
                }
                onClick={followMobileSection}
                style={{ animationDelay: `${idx * 45}ms` }}
                className="pio-hero-fallback pio-display pio-focus text-3xl font-semibold tracking-tight text-[#FAF8F0] hover:text-[#EDB957]"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="flex flex-col gap-3 border-t border-[#FAF8F0]/15 pt-6">
            <a
              href="#onboarding"
              onClick={followMobileSection}
              className="pio-focus inline-flex items-center justify-center gap-2 rounded-full bg-[#FAF8F0] px-6 py-3.5 text-base font-semibold text-[#214E3A]"
            >
              Join community
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </a>
            <LandingSignIn
              onClick={() => setMenuOpen(false)}
              className="pio-focus inline-flex items-center justify-center rounded-full border border-[#FAF8F0]/30 px-6 py-3.5 text-base font-medium text-[#FAF8F0]"
            >
              Sign in
            </LandingSignIn>
          </div>
        </dialog>
      )}
    </>
  );
}
