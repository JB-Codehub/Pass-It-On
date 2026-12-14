"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ArrowUpRight, Package } from "lucide-react";
import { LandingSignIn } from "../session";
import { StaggerChildren, prefersReducedMotion } from "../motion";

export interface PublicListing {
  id: string;
  title: string;
  condition: string;
  category: string;
  price_type: "FREE" | "FIXED" | "NEGOTIABLE";
  price_amount: string | null;
}

const aed = new Intl.NumberFormat("en-AE", {
  style: "currency",
  currency: "AED",
  maximumFractionDigits: 2,
});

export function MarketplacePreview({
  products,
}: {
  products: PublicListing[] | null;
}) {
  const sectionRef = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!products?.length || prefersReducedMotion() || !sectionRef.current) return;
    const section = sectionRef.current;
    const ctx = gsap.context(() => {
      StaggerChildren("[data-product-card]", section, 0.06);
    }, section);
    return () => ctx.revert();
  }, [products]);

  return (
    <section ref={sectionRef} id="marketplace" aria-labelledby="marketplace-heading" className="bg-[#E8D7BB]/35 py-14 sm:py-20">
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-5">
          <h2 id="marketplace-heading" className="pio-display text-3xl font-bold text-[#202D27] sm:text-5xl">
            Global marketplace
          </h2>
          <LandingSignIn section="#marketplace" className="pio-focus inline-flex min-h-11 items-center gap-2 rounded-full bg-[#214E3A] px-5 text-sm font-semibold text-[#FAF8F0]">
            Sign in to browse <ArrowUpRight size={16} aria-hidden="true" />
          </LandingSignIn>
        </div>
        {products?.length ? (
          <ul className="grid gap-4 min-[420px]:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5">
            {products.map((item) => (
              <li key={item.id} data-product-card className="rounded-2xl border border-[#214E3A]/15 bg-[#FAF8F0] p-5 text-[#202D27]">
                <Package className="mb-4 text-[#214E3A]" size={23} aria-hidden="true" />
                <p className="text-xs font-semibold text-[#214E3A]">{item.category}</p>
                <h3 className="pio-display mt-1 break-words text-lg font-bold">{item.title}</h3>
                <p className="mt-1 text-sm">{item.condition}</p>
                <p className="mt-3 font-bold text-[#214E3A]">
                  {item.price_type === "FREE" ? "Free" : item.price_amount && aed.format(Number(item.price_amount))}
                  {item.price_type === "NEGOTIABLE" && <span className="ml-2 text-xs font-medium">Negotiable</span>}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="rounded-2xl border border-[#214E3A]/15 bg-[#FAF8F0] p-6 text-[#202D27]">
            {products ? "There are no global listings yet." : "Global listings are temporarily unavailable."}
          </p>
        )}
      </div>
    </section>
  );
}
