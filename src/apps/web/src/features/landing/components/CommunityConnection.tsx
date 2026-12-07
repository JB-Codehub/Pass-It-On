"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { Lock } from "lucide-react";
import { COMMUNITY_UPDATES } from "../data";
import { StaggerChildren, prefersReducedMotion } from "../motion";

export function CommunityConnection() {
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      StaggerChildren("[data-comm-card]", sectionRef.current!, 0.08);
    }, sectionRef);
    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      id="community"
      aria-labelledby="community-heading"
      className="bg-[#E8D7BB]/30 py-20 sm:py-28"
    >
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
        <div className="mb-12 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-[#214E3A]">
              Community Connection · Public Preview
            </p>
            <h2
              id="community-heading"
              className="pio-display text-3xl font-bold text-[#202D27] sm:text-5xl"
            >
              A neighbourhood that stays in touch.
            </h2>
          </div>
          <p className="inline-flex items-center gap-2 text-xs font-medium text-[#202D27]/70">
            <Lock className="h-3.5 w-3.5 text-[#214E3A]" aria-hidden="true" />
            Private community posts remain behind membership authorization.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4">
          {COMMUNITY_UPDATES.map((item) => (
            <article
              key={item.id}
              data-comm-card
              className="flex flex-col justify-between rounded-2xl bg-[#FAF8F0] p-6 shadow-xs"
            >
              <div>
                <span className="inline-block rounded-full bg-[#214E3A]/10 px-3 py-1 text-xs font-semibold text-[#214E3A]">
                  {item.tag}
                </span>
                <h3 className="pio-display mt-4 text-lg font-bold text-[#202D27]">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#202D27]/75">
                  {item.summary}
                </p>
              </div>
              <p className="mt-6 border-t border-[#202D27]/10 pt-3 text-xs font-medium text-[#202D27]/75">
                {item.timeLabel}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
