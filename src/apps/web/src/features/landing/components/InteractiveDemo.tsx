"use client";

import Image from "next/image";
import { useState } from "react";
import { Calendar, CheckCircle2, MessageSquare, RotateCcw } from "lucide-react";

const SLOTS = ["Sat 10:30 AM", "Sat 4:00 PM", "Sun 11:00 AM"];

export function InteractiveDemo() {
  const [step, setStep] = useState<number>(0);
  const [selectedSlot, setSelectedSlot] = useState<string>(SLOTS[0]);

  const reset = () => {
    setStep(0);
    setSelectedSlot(SLOTS[0]);
  };

  return (
    <section
      id="experience"
      aria-labelledby="demo-heading"
      className="bg-[#E8D7BB]/40 py-20 sm:py-28"
    >
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
        <div className="mb-12 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-[#214E3A]">
              Interactive Demonstration · Simulated State Only
            </p>
            <h2
              id="demo-heading"
              className="pio-display text-3xl font-bold text-[#202D27] sm:text-5xl"
            >
              A better marketplace experience.
            </h2>
          </div>
          <button
            type="button"
            onClick={reset}
            className="pio-focus inline-flex items-center gap-2 self-start rounded-full border border-[#202D27]/20 bg-[#FAF8F0] px-4 py-2 text-xs font-semibold text-[#202D27] hover:border-[#214E3A]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset demonstration
          </button>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Sample Product Panel */}
          <div className="rounded-2xl bg-[#FAF8F0] p-6 shadow-sm lg:col-span-5">
            <div className="relative aspect-[16/10] overflow-hidden rounded-xl bg-[#E8D7BB]">
              <Image
                src="/assets/listings/city-bicycle.webp"
                alt="Sample commuter bicycle in interactive demonstration"
                fill
                sizes="(max-width: 1024px) 100vw, 40vw"
                className="object-cover"
              />
              <span className="absolute left-3 top-3 rounded-full bg-[#214E3A] px-3 py-1 text-xs font-semibold text-[#FAF8F0]">
                {step >= 3 ? "Reserved (Demo)" : "Available"}
              </span>
            </div>
            <div className="mt-5 flex items-baseline justify-between">
              <h3 className="pio-display text-xl font-bold text-[#202D27]">
                Lightweight Urban Commuter Bicycle
              </h3>
              <span className="text-lg font-bold text-[#214E3A]">AED 680</span>
            </div>
            <p className="mt-2 text-sm text-[#202D27]/75">
              Jumeirah Park · District 3 · Seller-defined pickup slots
            </p>

            <div className="mt-6">
              <p className="mb-2 text-xs font-semibold uppercase tracking-[0.12em] text-[#202D27]/65">
                1. Select seller appointment slot
              </p>
              <div className="flex flex-wrap gap-2">
                {SLOTS.map((slot) => (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => {
                      setSelectedSlot(slot);
                      if (step < 2) setStep(2);
                    }}
                    className={`pio-focus rounded-full px-3.5 py-2 text-xs font-semibold transition-colors ${
                      selectedSlot === slot
                        ? "bg-[#214E3A] text-[#FAF8F0]"
                        : "border border-[#202D27]/15 bg-transparent text-[#202D27]"
                    }`}
                  >
                    {slot}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Interactive Transaction Timeline */}
          <div className="flex flex-col justify-between rounded-2xl bg-[#FAF8F0] p-6 shadow-sm lg:col-span-7">
            <div>
              <h3 className="pio-display text-lg font-bold text-[#202D27]">
                Conversation &amp; Transaction Timeline
              </h3>
              <p className="mt-1 text-xs text-[#202D27]/65">
                No real reservations or messages are sent from this public
                preview.
              </p>

              <ol className="mt-6 space-y-4">
                {[
                  {
                    title: "Send private enquiry",
                    desc: "Ask about frame size and condition without sharing your phone number.",
                    icon: MessageSquare,
                  },
                  {
                    title: "Confirm appointment slot",
                    desc: `Selected slot: ${selectedSlot}`,
                    icon: Calendar,
                  },
                  {
                    title: "Reserve item",
                    desc: "Time-bound reservation holds the item for your scheduled handover.",
                    icon: CheckCircle2,
                  },
                  {
                    title: "Complete handover",
                    desc: "Both neighbours confirm collection in-app.",
                    icon: CheckCircle2,
                  },
                ].map((item, idx) => {
                  const done = step > idx;
                  const active = step === idx;
                  const Icon = item.icon;
                  return (
                    <li
                      key={item.title}
                      className={`flex items-start gap-4 rounded-xl border p-4 transition-colors ${
                        done
                          ? "border-[#214E3A]/30 bg-[#214E3A]/5"
                          : active
                            ? "border-[#DE8259] bg-[#DE8259]/5"
                            : "border-[#202D27]/10 opacity-60"
                      }`}
                    >
                      <Icon
                        className={`mt-0.5 h-5 w-5 shrink-0 ${
                          done ? "text-[#214E3A]" : "text-[#a64e31]"
                        }`}
                        aria-hidden="true"
                      />
                      <div>
                        <p className="text-sm font-bold text-[#202D27]">
                          {item.title}
                        </p>
                        <p className="mt-0.5 text-xs text-[#202D27]/75">
                          {item.desc}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#202D27]/10 pt-5">
              <span className="text-xs font-medium text-[#202D27]/70">
                {step >= 4 ? "Demonstration complete" : `Step ${step + 1} of 4`}
              </span>
              <button
                type="button"
                onClick={() => setStep((s) => (s < 4 ? s + 1 : 0))}
                className="pio-focus pio-btn rounded-full bg-[#214E3A] px-6 py-2.5 text-xs font-semibold text-[#FAF8F0] hover:bg-[#193c2c]"
              >
                {step === 0
                  ? "Send enquiry"
                  : step === 1
                    ? "Confirm slot"
                    : step === 2
                      ? "Reserve item"
                      : step === 3
                        ? "Confirm collection"
                        : "Restart demo"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
