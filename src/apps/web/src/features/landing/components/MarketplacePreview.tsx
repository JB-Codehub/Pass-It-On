"use client";

import { LandingSignIn } from "../session";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ArrowUpRight, BadgeCheck, Lock, X } from "lucide-react";
import { DEMO_PRODUCTS, type DemoProduct } from "../data";
import { StaggerChildren, prefersReducedMotion } from "../motion";

export function MarketplacePreview() {
  const sectionRef = useRef<HTMLElement>(null);
  const [selected, setSelected] = useState<DemoProduct | null>(null);
  const lastTriggerRef = useRef<HTMLButtonElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      StaggerChildren("[data-product-card]", sectionRef.current!, 0.06);
    }, sectionRef);
    return () => ctx.revert();
  }, []);

  useEffect(() => {
    if (selected) {
      closeBtnRef.current?.focus();
    }
  }, [selected]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && selected) {
        setSelected(null);
        lastTriggerRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selected]);

  return (
    <section
      ref={sectionRef}
      id="marketplace"
      aria-labelledby="marketplace-heading"
      className="bg-[#E8D7BB]/35 py-14 sm:py-20"
    >
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
        <div className="mb-12 flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-[#214E3A]">
              Demonstration Marketplace · Sample AED Listings
            </p>
            <h2
              id="marketplace-heading"
              className="pio-display text-3xl font-bold text-[#202D27] sm:text-5xl"
            >
              Give things a second life.
            </h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-[#202D27]/75 sm:text-base">
            Curated sample items circulating in Dubai residential communities.
            Select any item to preview details.
          </p>
        </div>

        {/* Asymmetric Editorial Grid */}
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {DEMO_PRODUCTS.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              data-product-card
              onClick={(e) => {
                lastTriggerRef.current = e.currentTarget;
                setSelected(item);
              }}
              style={{
                backgroundColor: "transparent",
                padding: 0,
                border: "none",
              }}
              className={`pio-focus pio-photo-trigger group block w-full text-left ${
                idx === 0 ? "sm:col-span-2" : ""
              }`}
            >
              <div
                className={`pio-photo relative overflow-hidden rounded-xl bg-[#E8D7BB] ${
                  idx === 0 ? "aspect-[16/10]" : "aspect-[4/5]"
                }`}
              >
                <Image
                  src={item.image}
                  alt={item.alt}
                  fill
                  sizes={
                    idx === 0
                      ? "(max-width: 640px) 100vw, 50vw"
                      : "(max-width: 640px) 100vw, 25vw"
                  }
                  className="object-cover"
                />
                <div className="absolute left-3 top-3 flex items-center gap-2">
                  <span className="rounded-full bg-[#FAF8F0]/95 px-3 py-1 text-xs font-semibold text-[#202D27]">
                    {item.type}
                  </span>
                  {item.verified && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#214E3A] px-2.5 py-1 text-xs font-medium text-[#FAF8F0]">
                      <BadgeCheck
                        className="h-3.5 w-3.5 text-[#EDB957]"
                        aria-hidden="true"
                      />
                      Verified
                    </span>
                  )}
                </div>
                <div className="absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-full bg-[#202D27]/85 px-3 py-1.5 text-xs font-medium text-[#FAF8F0] opacity-0 transition-opacity duration-200 group-hover:opacity-100">
                  Quick view
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </div>
              </div>

              <div className="mt-3.5 flex items-start justify-between gap-3">
                <div>
                  <h3 className="pio-display text-base font-bold text-[#202D27] group-hover:text-[#214E3A]">
                    {item.title}
                  </h3>
                  <p className="mt-0.5 text-xs text-[#202D27]/65">
                    {item.condition} · {item.community}
                  </p>
                </div>
                <span className="shrink-0 text-sm font-bold text-[#214E3A]">
                  {item.priceAed !== null ? `AED ${item.priceAed}` : "Free"}
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Accessible Listing Preview Dialog */}
      {selected && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="preview-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#202D27]/60 p-4 backdrop-blur-xs"
          onClick={() => {
            setSelected(null);
            lastTriggerRef.current?.focus();
          }}
        >
          <div
            className="relative w-full max-w-2xl overflow-hidden rounded-2xl bg-[#FAF8F0] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              ref={closeBtnRef}
              type="button"
              onClick={() => {
                setSelected(null);
                lastTriggerRef.current?.focus();
              }}
              aria-label="Close listing preview"
              className="pio-focus absolute right-4 top-4 z-10 inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#FAF8F0]/90 text-[#202D27] shadow-sm hover:bg-[#FAF8F0]"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>

            <div className="grid grid-cols-1 md:grid-cols-2">
              <div className="relative aspect-square bg-[#E8D7BB]">
                <Image
                  src={selected.image}
                  alt={selected.alt}
                  fill
                  sizes="(max-width: 768px) 100vw, 320px"
                  className="object-cover"
                />
              </div>

              <div className="flex flex-col justify-between p-6">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="rounded-full bg-[#E8D7BB] px-2.5 py-1 font-semibold text-[#202D27]">
                      Demonstration item
                    </span>
                    {selected.verified && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#214E3A]/10 px-2.5 py-1 font-semibold text-[#214E3A]">
                        <BadgeCheck
                          className="h-3.5 w-3.5"
                          aria-hidden="true"
                        />
                        Verified
                      </span>
                    )}
                  </div>

                  <h3
                    id="preview-title"
                    className="pio-display mt-3 text-2xl font-bold text-[#202D27]"
                  >
                    {selected.title}
                  </h3>
                  <p className="mt-1 text-lg font-bold text-[#214E3A]">
                    {selected.priceAed !== null
                      ? `AED ${selected.priceAed}`
                      : "Free to neighbour"}
                  </p>
                  <p className="mt-3 text-sm leading-relaxed text-[#202D27]/80">
                    {selected.description}
                  </p>

                  <dl className="mt-4 space-y-1.5 border-t border-[#202D27]/10 pt-4 text-xs text-[#202D27]/70">
                    <div className="flex justify-between">
                      <dt>Condition</dt>
                      <dd className="font-semibold text-[#202D27]">
                        {selected.condition}
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt>Community</dt>
                      <dd className="font-semibold text-[#202D27]">
                        {selected.community}
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt>Seller</dt>
                      <dd className="font-semibold text-[#202D27]">
                        {selected.sellerAlias}
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="mt-6 rounded-xl bg-[#214E3A]/5 p-3.5">
                  <p className="flex items-center gap-2 text-xs font-medium text-[#214E3A]">
                    <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    Sign in with your community invitation to message or
                    reserve.
                  </p>
                  <div className="mt-3 flex gap-2">
                    <LandingSignIn
                      section="#marketplace"
                      className="pio-focus pio-btn flex-1 rounded-full bg-[#214E3A] px-4 py-2.5 text-center text-xs font-semibold text-[#FAF8F0] hover:bg-[#193c2c]"
                    >
                      Sign in to enquire
                    </LandingSignIn>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
