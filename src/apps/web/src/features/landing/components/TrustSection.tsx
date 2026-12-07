"use client";

import { useEffect, useRef, useState } from "react";
import { TRUST_PILLARS } from "../data";
import { SVGPathDraw } from "../motion";

const REVIEW_STATES = [
  {
    key: "submitted",
    label: "Submitted",
    note: "Resident submits listing with photos and pickup slots.",
  },
  {
    key: "under-review",
    label: "Under review",
    note: "Community administrator checks category and guidelines.",
  },
  {
    key: "approved",
    label: "Published",
    note: "The listing is visible to approved members of the community.",
  },
] as const;

export function TrustSection() {
  const [activePillar, setActivePillar] = useState(TRUST_PILLARS[0].id);
  const [reviewIdx, setReviewIdx] = useState(2);
  const checkPathRef = useRef<SVGPathElement>(null);

  useEffect(() => {
    SVGPathDraw(checkPathRef.current, 0.55);
  }, [activePillar, reviewIdx]);

  const currentPillar =
    TRUST_PILLARS.find((p) => p.id === activePillar) ?? TRUST_PILLARS[0];

  return (
    <section
      id="trust"
      aria-labelledby="trust-heading"
      className="bg-[#214E3A] py-20 text-[#FAF8F0] sm:py-28"
    >
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="min-w-0 lg:col-span-5">
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-[#EDB957]">
              Trust Begins Close to Home
            </p>
            <h2
              id="trust-heading"
              className="pio-display text-3xl font-bold text-[#FAF8F0] sm:text-5xl"
            >
              A community you can trust.
            </h2>
            <p className="mt-5 text-base leading-relaxed text-[#FAF8F0]/80">
              Select any safeguard to see how Pass It On protects resident
              privacy and listing quality.
            </p>

            {/* Interactive Listing Review State Demo */}
            <div className="mt-10 rounded-2xl border border-[#FAF8F0]/15 bg-[#183b2c] p-5">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#A7BEA2]">
                Visual demonstration · Listing moderation flow
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                {REVIEW_STATES.map((st, idx) => (
                  <button
                    key={st.key}
                    type="button"
                    onClick={() => setReviewIdx(idx)}
                    aria-pressed={reviewIdx === idx}
                    className={`pio-focus rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                      reviewIdx === idx
                        ? "bg-[#EDB957] text-[#202D27]"
                        : "bg-[#FAF8F0]/10 text-[#FAF8F0]/80 hover:bg-[#FAF8F0]/20"
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>
              <p className="mt-4 text-sm text-[#FAF8F0]/90" aria-live="polite">
                {REVIEW_STATES[reviewIdx].note}
              </p>
            </div>
          </div>

          <div className="min-w-0 lg:col-span-7">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {TRUST_PILLARS.map((pillar) => {
                const selected = pillar.id === activePillar;
                return (
                  <button
                    key={pillar.id}
                    type="button"
                    onClick={() => setActivePillar(pillar.id)}
                    aria-pressed={selected}
                    className={`pio-focus block min-w-0 rounded-xl border p-4 text-left transition-colors sm:p-5 ${
                      selected
                        ? "border-[#EDB957] bg-[#FAF8F0]/10"
                        : "border-[#FAF8F0]/15 bg-transparent hover:border-[#FAF8F0]/35"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="pio-display text-base font-bold leading-snug text-[#FAF8F0]">
                        {pillar.title}
                      </h3>
                      <svg
                        width="22"
                        height="22"
                        viewBox="0 0 24 24"
                        fill="none"
                        aria-hidden="true"
                        className="shrink-0"
                      >
                        <circle
                          cx="12"
                          cy="12"
                          r="9.5"
                          stroke={selected ? "#EDB957" : "#A7BEA2"}
                          strokeWidth="1.5"
                        />
                        {selected && (
                          <path
                            ref={checkPathRef}
                            d="M8 12.5L10.8 15.2L16.5 9.5"
                            stroke="#EDB957"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        )}
                      </svg>
                    </div>
                    <p className="mt-2 text-sm leading-relaxed text-[#e0ebdd]">
                      {pillar.summary}
                    </p>
                  </button>
                );
              })}
            </div>

            <div
              className="mt-6 rounded-xl bg-[#FAF8F0] p-6 text-[#202D27]"
              aria-live="polite"
            >
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#214E3A]">
                {currentPillar.title}
              </p>
              <p className="mt-2 text-sm leading-relaxed text-[#202D27]/85 sm:text-base">
                {currentPillar.detail}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
