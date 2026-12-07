"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ImageMaskReveal, TextReveal, prefersReducedMotion } from "../motion";

export function BrandStatement() {
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      TextReveal("[data-stmt-line]", {
        stagger: 0.12,
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top 75%",
          once: true,
        },
      });
      ImageMaskReveal("[data-stmt-img]", {
        scrollTrigger: {
          trigger: "[data-stmt-img]",
          start: "top 80%",
          once: true,
        },
      });
    }, sectionRef);
    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      id="statement"
      aria-labelledby="statement-heading"
      className="bg-[#FAF8F0] py-14 sm:py-20 lg:py-24"
    >
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <p className="mb-4 text-xs font-semibold uppercase tracking-[0.18em] text-[#267D80]">
              The Philosophy
            </p>
            <h2
              id="statement-heading"
              className="pio-display text-[clamp(2.25rem,5.4vw,4.75rem)] font-extrabold leading-[1.03] text-[#202D27]"
            >
              <span className="pio-line-mask">
                <span data-stmt-line className="pio-line-inner">
                  Someone&apos;s{" "}
                  <span className="pio-serif font-normal italic text-[#a64e31]">
                    unused.
                  </span>
                </span>
              </span>
              <span className="pio-line-mask">
                <span data-stmt-line className="pio-line-inner">
                  Someone else&apos;s{" "}
                  <span className="pio-serif font-normal italic text-[#214E3A]">
                    useful.
                  </span>
                </span>
              </span>
            </h2>
            <p className="mt-8 max-w-2xl text-base leading-relaxed text-[#202D27]/75 sm:text-lg">
              Every item has another story. Good things deserve a second life,
              and sharing within your own residential community turns everyday
              decluttering into meaningful neighbourhood connection.
            </p>
          </div>

          <div className="lg:col-span-4">
            <div
              data-stmt-img
              className="pio-curtain pio-photo relative aspect-[4/5] overflow-hidden rounded-2xl bg-[#E8D7BB]"
            >
              <Image
                src="/assets/welcome/preloved-dubai-interior.webp"
                alt="Pre-loved olive armchair beside books in a sunlit Dubai apartment"
                fill
                sizes="(max-width: 1024px) 100vw, 33vw"
                className="object-cover"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
