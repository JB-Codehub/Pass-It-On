"use client";

import Image from "next/image";
import { useState } from "react";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { LOCAL_OFFERS, type LocalOffer } from "../data";

const CATEGORIES = [
  "All",
  "Dining",
  "Groceries",
  "Wellness",
  "Repairs",
] as const;

export function LocalOffers() {
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>("All");
  const [featuredIdx, setFeaturedIdx] = useState(0);
  const [paused, setPaused] = useState(true);
  const [activeOffer, setActiveOffer] = useState<LocalOffer | null>(null);

  const filtered =
    category === "All"
      ? LOCAL_OFFERS
      : LOCAL_OFFERS.filter((o) => o.category === category);

  const current = filtered[featuredIdx % filtered.length] ?? LOCAL_OFFERS[0];

  return (
    <section
      id="offers"
      aria-labelledby="offers-heading"
      className="bg-[#FAF8F0] py-20 sm:py-28"
    >
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
        <div className="mb-10 flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-[#267D80]">
              Sample neighbourhood offers
            </p>
            <h2
              id="offers-heading"
              className="pio-display text-3xl font-bold text-[#202D27] sm:text-5xl"
            >
              Discover local offers.
            </h2>
          </div>

          <div
            className="flex flex-wrap gap-2"
            role="group"
            aria-label="Filter offers by category"
          >
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setCategory(cat);
                  setFeaturedIdx(0);
                }}
                className={`pio-focus rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
                  category === cat ? "pio-btn-primary" : "pio-btn-outline"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Featured Offer */}
        <div className="grid grid-cols-1 items-center gap-8 rounded-2xl bg-[#E8D7BB]/40 p-6 lg:grid-cols-12 lg:p-8">
          <div className="pio-photo relative aspect-[16/10] overflow-hidden rounded-xl bg-[#E8D7BB] lg:col-span-7">
            <Image
              src={current.image}
              alt={current.alt}
              fill
              sizes="(max-width: 1024px) 100vw, 55vw"
              className="object-cover"
            />
            <span className="absolute left-4 top-4 rounded-full bg-[#EDB957] px-3.5 py-1 text-xs font-bold text-[#202D27]">
              {current.discount}
            </span>
          </div>

          <div className="lg:col-span-5">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#214E3A]">
              {current.merchant} · {current.community}
            </p>
            <h3 className="pio-display mt-2 text-2xl font-bold text-[#202D27] sm:text-3xl">
              {current.title}
            </h3>
            <p className="mt-3 text-sm leading-relaxed text-[#202D27]/80">
              {current.terms}
            </p>
            <p className="mt-2 text-xs font-medium text-[#202D27]/75">
              {current.expiry}
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setActiveOffer(current)}
                className="pio-focus pio-btn rounded-full bg-[#214E3A] px-5 py-2.5 text-xs font-semibold text-[#FAF8F0] hover:bg-[#193c2c]"
              >
                View offer details
              </button>

              <div className="ml-auto flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPaused((p) => !p)}
                  aria-label={
                    paused ? "Resume offer rotation" : "Pause offer rotation"
                  }
                  className="pio-focus inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#202D27]/20 text-[#202D27]"
                >
                  {paused ? (
                    <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setFeaturedIdx(
                      (i) => (i - 1 + filtered.length) % filtered.length,
                    )
                  }
                  aria-label="Previous offer"
                  className="pio-focus inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#202D27]/20 text-[#202D27]"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setFeaturedIdx((i) => (i + 1) % filtered.length)
                  }
                  aria-label="Next offer"
                  className="pio-focus inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#202D27]/20 text-[#202D27]"
                >
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {activeOffer && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="offer-modal-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#202D27]/60 p-4"
            onClick={() => setActiveOffer(null)}
          >
            <div
              className="w-full max-w-md rounded-2xl bg-[#FAF8F0] p-6 shadow-xl"
              onClick={(e) => e.stopPropagation()}
            >
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#214E3A]">
                {activeOffer.merchant}
              </p>
              <h3
                id="offer-modal-title"
                className="pio-display mt-2 text-xl font-bold text-[#202D27]"
              >
                {activeOffer.title}
              </h3>
              <p className="mt-3 text-sm text-[#202D27]/80">
                {activeOffer.terms}
              </p>
              <p className="mt-2 text-xs text-[#202D27]/75">
                Available in: {activeOffer.community} · {activeOffer.expiry}
              </p>
              <button
                type="button"
                onClick={() => setActiveOffer(null)}
                className="pio-focus mt-6 w-full rounded-full bg-[#214E3A] py-2.5 text-xs font-semibold text-[#FAF8F0]"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
