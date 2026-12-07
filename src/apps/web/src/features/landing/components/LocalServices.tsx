"use client";

import Image from "next/image";
import { useState } from "react";
import { LOCAL_SERVICES, type LocalService } from "../data";

const SERVICE_CATS = [
  "All",
  "Furniture shifting",
  "Packaging",
  "Cleaning",
  "Repairs",
  "Maintenance",
  "Delivery",
] as const;

export function LocalServices() {
  const [cat, setCat] = useState<(typeof SERVICE_CATS)[number]>("All");
  const [activeService, setActiveService] = useState<LocalService>(
    LOCAL_SERVICES[0],
  );

  const list =
    cat === "All"
      ? LOCAL_SERVICES
      : LOCAL_SERVICES.filter((s) => s.category === cat);

  return (
    <section
      id="services"
      aria-labelledby="services-heading"
      className="bg-[#FAF8F0] py-20 sm:py-28 border-t border-[#202D27]/10"
    >
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
        <div className="mb-10">
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-[#a64e31]">
            Sample neighbourhood services
          </p>
          <h2
            id="services-heading"
            className="pio-display text-3xl font-bold text-[#202D27] sm:text-5xl"
          >
            Practical help, right around the corner.
          </h2>
        </div>

        <div className="mb-8 flex flex-wrap gap-2">
          {SERVICE_CATS.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => {
                setCat(c);
                const first =
                  c === "All"
                    ? LOCAL_SERVICES[0]
                    : LOCAL_SERVICES.find((s) => s.category === c);
                if (first) setActiveService(first);
              }}
              className={`pio-focus rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
                cat === c
                  ? "bg-[#214E3A] text-[#FAF8F0]"
                  : "border border-[#202D27]/15 text-[#202D27] hover:border-[#214E3A]"
              }`}
            >
              {c}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-5">
            {list.map((srv) => {
              const selected = srv.id === activeService.id;
              return (
                <button
                  key={srv.id}
                  type="button"
                  onClick={() => setActiveService(srv)}
                  className={`pio-focus w-full rounded-xl border p-4 text-left transition-colors ${
                    selected
                      ? "border-[#214E3A] bg-[#214E3A]/5"
                      : "border-[#202D27]/10 hover:border-[#202D27]/30"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#267D80]">
                      {srv.category}
                    </span>
                    <span className="text-xs font-semibold text-[#202D27]/70">
                      {srv.rateHint}
                    </span>
                  </div>
                  <h3 className="pio-display mt-1 text-base font-bold text-[#202D27]">
                    {srv.name}
                  </h3>
                  <p className="mt-0.5 text-xs text-[#202D27]/70">
                    {srv.provider} · {srv.area}
                  </p>
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-7">
            <div className="overflow-hidden rounded-2xl bg-[#E8D7BB]/35">
              <div className="pio-photo relative aspect-[16/9] overflow-hidden bg-[#E8D7BB]">
                <Image
                  src={activeService.image}
                  alt={activeService.alt}
                  fill
                  sizes="(max-width: 1024px) 100vw, 55vw"
                  className="object-cover"
                />
              </div>
              <div className="p-6 sm:p-8">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#214E3A]">
                  {activeService.provider} · {activeService.availability}
                </p>
                <h3 className="pio-display mt-2 text-2xl font-bold text-[#202D27]">
                  {activeService.name}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-[#202D27]/80">
                  {activeService.description}
                </p>
                <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-[#202D27]/10 pt-4 text-xs">
                  <span className="font-semibold text-[#202D27]">
                    Service area: {activeService.area}
                  </span>
                  <a
                    href="#onboarding"
                    className="pio-focus rounded-full bg-[#214E3A] px-5 py-2.5 font-semibold text-[#FAF8F0] hover:bg-[#193c2c]"
                  >
                    Sign in to enquire
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
