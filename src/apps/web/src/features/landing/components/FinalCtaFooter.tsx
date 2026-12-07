"use client";

import { LandingSignIn } from "../session";
import Image from "next/image";
import { ArrowUpRight } from "lucide-react";

export function FinalCtaFooter() {
  return (
    <>
      {/* Section 12 — Final Cinematic CTA */}
      <section
        aria-labelledby="final-cta-heading"
        className="relative overflow-hidden bg-[#214E3A] py-24 text-[#FAF8F0] sm:py-32"
      >
        <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <p className="mb-4 text-xs font-semibold uppercase tracking-[0.18em] text-[#EDB957]">
                Good Things Come Around
              </p>
              <h2
                id="final-cta-heading"
                className="pio-display text-[clamp(2.25rem,5vw,4.5rem)] font-extrabold leading-[1.02] text-[#FAF8F0]"
              >
                Good things are even better{" "}
                <em className="pio-serif font-normal italic text-[#E8D7BB]">
                  together.
                </em>
              </h2>
              <div className="mt-8 flex flex-wrap gap-4">
                <a
                  href="#onboarding"
                  className="pio-focus pio-btn inline-flex items-center gap-2 rounded-full bg-[#FAF8F0] px-7 py-3.5 text-sm font-semibold text-[#214E3A] hover:bg-[#E8D7BB]"
                >
                  Join your community
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </a>
                <LandingSignIn
                  className="pio-focus pio-btn inline-flex items-center gap-2 rounded-full border border-[#FAF8F0]/30 px-6 py-3.5 text-sm font-semibold text-[#FAF8F0] hover:bg-[#FAF8F0]/10"
                >
                  Sign in
                </LandingSignIn>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="pio-photo relative aspect-video overflow-hidden rounded-2xl bg-[#183b2c]">
                <Image
                  src="/assets/welcome/neighbourhood-handover.webp"
                  alt="Dubai neighbours pass a box of books and a toy with the Pass It On mark"
                  fill
                  sizes="(max-width: 1024px) 100vw, 40vw"
                  className="object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 13 — Footer */}
      <footer className="bg-[#202D27] pt-16 pb-10 text-[#FAF8F0]">
        <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
          <div className="grid grid-cols-2 gap-8 border-b border-[#FAF8F0]/15 pb-12 md:grid-cols-4">
            <div className="col-span-2 md:col-span-1">
              <p className="pio-display text-base font-bold text-[#FAF8F0]">
                Pass It On
              </p>
              <p className="mt-2 text-xs leading-relaxed text-[#FAF8F0]/70">
                Valuable things should circulate within trusted residential
                communities across Dubai and the UAE.
              </p>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#A7BEA2]">
                Explore
              </p>
              <ul className="mt-3 space-y-2 text-xs text-[#FAF8F0]/80">
                <li>
                  <a href="#marketplace" className="hover:text-[#EDB957]">
                    Marketplace
                  </a>
                </li>
                <li>
                  <a href="#how-it-works" className="hover:text-[#EDB957]">
                    How it works
                  </a>
                </li>
                <li>
                  <a href="#offers" className="hover:text-[#EDB957]">
                    Local offers
                  </a>
                </li>
                <li>
                  <a href="#services" className="hover:text-[#EDB957]">
                    Services
                  </a>
                </li>
              </ul>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#A7BEA2]">
                Communities
              </p>
              <ul className="mt-3 space-y-2 text-xs text-[#FAF8F0]/80">
                <li>
                  <a href="#onboarding" className="hover:text-[#EDB957]">
                    Administrator enquiries
                  </a>
                </li>
                <li>
                  <a href="#trust" className="hover:text-[#EDB957]">
                    Trust &amp; verification
                  </a>
                </li>
                <li>
                  <a href="#community" className="hover:text-[#EDB957]">
                    Community guidelines
                  </a>
                </li>
              </ul>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#A7BEA2]">
                Legal &amp; Support
              </p>
              <ul className="mt-3 space-y-2 text-xs text-[#FAF8F0]/80">
                <li>
                  <LandingSignIn
                    section="#onboarding"
                    className="hover:text-[#EDB957]"
                  >
                    Resident sign in
                  </LandingSignIn>
                </li>
                <li>
                  <a href="#onboarding" className="hover:text-[#EDB957]">
                    FAQ &amp; Privacy
                  </a>
                </li>
                <li>
                  <span className="text-[#FAF8F0]/75">
                    hello@passiton.ae · Dubai, UAE
                  </span>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-8 overflow-hidden">
            <p
              aria-hidden="true"
              className="pio-display select-none text-[clamp(3rem,12vw,9.5rem)] font-extrabold leading-none tracking-tighter text-[#FAF8F0]/10"
            >
              PASS IT ON
            </p>
          </div>
        </div>
      </footer>
    </>
  );
}
