"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import { attachMagneticButton, prefersReducedMotion } from "../motion";

export function HeroSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const primaryBtnRef = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    const cleanupMagnetic = attachMagneticButton(primaryBtnRef.current, 0.18);
    if (prefersReducedMotion()) return cleanupMagnetic;

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
      tl.fromTo(
        "[data-hero-line]",
        { yPercent: 100, opacity: 0 },
        { yPercent: 0, opacity: 1, duration: 0.55, stagger: 0.08 },
        0.15,
      )
        .fromTo(
          "[data-hero-media]",
          { clipPath: "inset(8% 0% 8% 0%)", scale: 1.04 },
          { clipPath: "inset(0% 0% 0% 0%)", scale: 1, duration: 0.75 },
          0.25,
        )
        .fromTo(
          "[data-hero-cta]",
          { y: 16, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.5, stagger: 0.08 },
          0.45,
        )
        .fromTo(
          "[data-hero-meta]",
          { opacity: 0, y: 10 },
          { opacity: 1, y: 0, duration: 0.45, stagger: 0.06 },
          0.6,
        );
    }, sectionRef);

    return () => {
      cleanupMagnetic();
      ctx.revert();
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      id="discover"
      aria-labelledby="hero-headline"
      className="relative bg-[#FAF8F0] pt-24 pb-12 sm:pt-28 lg:pt-28 lg:pb-16"
    >
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Editorial Copy */}
          <div className="lg:col-span-6">
            <p
              data-hero-meta
              className="mb-5 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#214E3A]"
            >
              <span
                className="h-2 w-2 rounded-full bg-[#DE8259]"
                aria-hidden="true"
              />
              Dubai &amp; UAE Private Residential Communities
            </p>

            <h1
              id="hero-headline"
              className="pio-display text-[clamp(2.75rem,6.2vw,5.5rem)] font-extrabold leading-[1.08] text-[#202D27]"
            >
              <span className="pio-line-mask">
                <span data-hero-line className="pio-line-inner">
                  Good things
                </span>
              </span>
              <span className="pio-line-mask">
                <span data-hero-line className="pio-line-inner text-[#214E3A]">
                  come{" "}
                  <em className="pio-serif font-normal italic text-[#a64e31]">
                    around.
                  </em>
                </span>
              </span>
            </h1>

            <p
              data-hero-cta
              className="mt-6 max-w-xl text-base leading-relaxed text-[#202D27]/80 sm:text-lg"
            >
              Buy, sell, share and connect with the people who make your
              neighborhood home.
            </p>

            <div
              data-hero-cta
              className="mt-8 flex flex-wrap items-center gap-4"
            >
              <a
                ref={primaryBtnRef}
                href="#onboarding"
                className="pio-focus pio-btn pio-btn-primary inline-flex items-center gap-2 rounded-full px-7 py-3.5 text-sm font-semibold sm:text-base"
              >
                Join your community
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </a>
              <a
                href="#marketplace"
                className="pio-focus pio-btn pio-btn-outline inline-flex items-center gap-2 rounded-full px-6 py-3.5 text-sm font-semibold sm:text-base"
              >
                Explore marketplace
              </a>
            </div>

            <div
              data-hero-meta
              className="mt-12 flex flex-wrap items-center gap-x-8 gap-y-3 border-t border-[#202D27]/10 pt-6 text-xs font-medium text-[#202D27]/75"
            >
              <span>Invite-only residential access</span>
              <span>Admin-regulated categories</span>
              <span>Privacy-first handovers</span>
            </div>
          </div>

          {/* Cinematic Visual */}
          <div className="lg:col-span-6">
            <div
              data-hero-media
              className="pio-curtain pio-photo relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-[#E8D7BB] lg:aspect-[1/1]"
            >
              <Image
                src="/assets/welcome/courtyard-chair-handover.webp"
                alt="Two neighbours pass on an oak chair in a sunlit Dubai courtyard"
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover object-center"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#14251D]/90 via-[#14251D]/65 to-transparent p-6 text-[#FAF8F0]">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#E8D7BB]">
                  Everyday circulation
                </p>
                <p className="mt-1 text-sm sm:text-base">
                  Valuable things belong in trusted hands, a short walk away.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Subtle Scroll Indicator */}
        <div
          data-hero-meta
          className="mt-10 hidden items-center justify-between text-xs font-medium text-[#202D27]/75 lg:flex"
        >
          <a
            href="#statement"
            className="pio-focus inline-flex items-center gap-1.5 hover:text-[#214E3A]"
            aria-label="Scroll to brand statement"
          >
            <span>Follow the story</span>
            <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>
      </div>
    </section>
  );
}
