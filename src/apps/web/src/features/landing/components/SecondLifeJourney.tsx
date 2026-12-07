"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { JOURNEY_CHAPTERS } from "../data";
import { ensureGsapRegistered, prefersReducedMotion } from "../motion";

export function SecondLifeJourney() {
  const sectionRef = useRef<HTMLElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    ensureGsapRegistered();

    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();
      mm.add("(min-width: 1024px)", () => {
        const chapters = gsap.utils.toArray<HTMLElement>("[data-journey-step]");
        chapters.forEach((el, idx) => {
          ScrollTrigger.create({
            trigger: el,
            start: "top center",
            end: "bottom center",
            onEnter: () => setActiveIndex(idx),
            onEnterBack: () => setActiveIndex(idx),
          });
        });
      });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  const activeChapter = JOURNEY_CHAPTERS[activeIndex] ?? JOURNEY_CHAPTERS[0];

  return (
    <section
      ref={sectionRef}
      id="how-it-works"
      aria-labelledby="journey-heading"
      className="bg-[#FAF8F0] py-20 sm:py-28"
    >
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
        <div className="mb-14 max-w-2xl">
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-[#a64e31]">
            The Second-Life Journey
          </p>
          <h2
            id="journey-heading"
            className="pio-display text-3xl font-bold text-[#202D27] sm:text-5xl"
          >
            One sofa. Two neighbours. Six quiet steps.
          </h2>
        </div>

        {/* Desktop Sticky Storytelling */}
        <div className="hidden lg:grid lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-5 space-y-24 py-8">
            {JOURNEY_CHAPTERS.map((ch, idx) => {
              const isActive = idx === activeIndex;
              return (
                <article
                  key={ch.step}
                  data-journey-step
                  className={`transition-opacity duration-300 ${
                    isActive ? "opacity-100" : "opacity-45"
                  }`}
                >
                  <span className="pio-display text-xs font-bold tracking-[0.18em] text-[#214E3A]">
                    CHAPTER {ch.step}
                  </span>
                  <h3 className="pio-display mt-2 text-2xl font-bold text-[#202D27]">
                    {ch.title}
                  </h3>
                  <p className="mt-3 text-base leading-relaxed text-[#202D27]/75">
                    {ch.caption}
                  </p>
                </article>
              );
            })}
          </div>

          <div className="lg:col-span-7">
            <div className="sticky top-28">
              <div className="relative aspect-[16/11] overflow-hidden rounded-2xl bg-[#E8D7BB]">
                {JOURNEY_CHAPTERS.map((ch, idx) => (
                  <Image
                    key={ch.step}
                    src={ch.image}
                    alt={ch.alt}
                    fill
                    sizes="58vw"
                    className={`object-cover transition-opacity duration-500 ${
                      idx === activeIndex ? "opacity-100" : "opacity-0"
                    }`}
                  />
                ))}

                {/* Animated UI Overlay */}
                <div className="absolute bottom-5 left-5 right-5 flex items-center justify-between rounded-xl bg-[#FAF8F0]/95 px-5 py-4 shadow-lg backdrop-blur-xs">
                  <div>
                    <span className="inline-block rounded-full bg-[#214E3A] px-3 py-1 text-xs font-semibold text-[#FAF8F0]">
                      {activeChapter.uiBadge}
                    </span>
                    <p className="mt-1.5 text-sm font-medium text-[#202D27]">
                      {activeChapter.uiDetail}
                    </p>
                  </div>
                  <div className="text-right text-xs font-semibold text-[#202D27]/75">
                    {activeIndex + 1} / {JOURNEY_CHAPTERS.length}
                  </div>
                </div>
              </div>

              {/* Chapter Progress Bar */}
              <div className="mt-4 flex gap-2" aria-hidden="true">
                {JOURNEY_CHAPTERS.map((ch, idx) => (
                  <div
                    key={ch.step}
                    className={`h-1 flex-1 rounded-full transition-colors duration-300 ${
                      idx <= activeIndex ? "bg-[#214E3A]" : "bg-[#202D27]/15"
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Mobile & Tablet Stacked Chapters */}
        <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:hidden">
          {JOURNEY_CHAPTERS.map((ch) => (
            <article key={ch.step} className="space-y-3">
              <div className="relative aspect-[16/10] overflow-hidden rounded-xl bg-[#E8D7BB]">
                <Image
                  src={ch.image}
                  alt={ch.alt}
                  fill
                  sizes="(max-width: 768px) 100vw, 50vw"
                  className="object-cover"
                />
                <span className="absolute left-3 top-3 rounded-full bg-[#214E3A] px-3 py-1 text-xs font-semibold text-[#FAF8F0]">
                  {ch.step} · {ch.uiBadge}
                </span>
              </div>
              <h3 className="pio-display text-xl font-bold text-[#202D27]">
                {ch.title}
              </h3>
              <p className="text-sm leading-relaxed text-[#202D27]/75">
                {ch.caption}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
