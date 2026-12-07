"use client";

import { LandingSignIn } from "../session";
import { useState } from "react";
import { ArrowUpRight, CheckCircle2 } from "lucide-react";

const ONBOARDING_STEPS = [
  "Receive an invitation from your community administrator.",
  "Open your invitation link or scan the community QR code.",
  "Register your account with phone and password.",
  "Follow your community’s membership approval process.",
  "Access your private residential marketplace.",
];

export function OnboardingSection() {
  const [adminSent, setAdminSent] = useState(false);

  return (
    <section
      id="onboarding"
      aria-labelledby="onboarding-heading"
      className="bg-[#FAF8F0] py-20 sm:py-28"
    >
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-[#214E3A]">
              Private Invitation Onboarding
            </p>
            <h2
              id="onboarding-heading"
              className="pio-display text-3xl font-bold text-[#202D27] sm:text-5xl"
            >
              Your community. Your invitation.
            </h2>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-[#202D27]/75">
              Residents cannot search or join private communities without
              authorization. Every neighbourhood is onboarded through its
              administrator.
            </p>

            <ol className="mt-8 space-y-4">
              {ONBOARDING_STEPS.map((text, idx) => (
                <li key={text} className="flex items-start gap-4">
                  <span className="pio-display flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#214E3A] text-xs font-bold text-[#FAF8F0]">
                    0{idx + 1}
                  </span>
                  <span className="pt-1 text-sm font-medium text-[#202D27] sm:text-base">
                    {text}
                  </span>
                </li>
              ))}
            </ol>

            <div className="mt-8 flex flex-wrap gap-3">
              <LandingSignIn
                section="#onboarding"
                className="pio-focus pio-btn inline-flex items-center gap-2 rounded-full bg-[#214E3A] px-6 py-3 text-sm font-semibold text-[#FAF8F0] hover:bg-[#193c2c]"
              >
                Sign in
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </LandingSignIn>
            </div>
          </div>

          {/* Administrator Enquiry Flow */}
          <div className="rounded-2xl border border-[#202D27]/15 bg-[#E8D7BB]/30 p-6 sm:p-8 lg:col-span-6">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#a64e31]">
              For Community Administrators
            </p>
            <h3 className="pio-display mt-2 text-2xl font-bold text-[#202D27]">
              Bring Pass It On to your residential community
            </h3>
            <p className="mt-2 text-sm text-[#202D27]/75">
              Manage membership approvals, listing categories, and local offers
              in one private workspace.
            </p>

            {adminSent ? (
              <div className="mt-6 rounded-xl bg-[#214E3A] p-5 text-[#FAF8F0]">
                <p className="flex items-center gap-2 text-sm font-semibold">
                  <CheckCircle2
                    className="h-4 w-4 text-[#EDB957]"
                    aria-hidden="true"
                  />
                  Onboarding preview complete
                </p>
                <p className="mt-1 text-xs text-[#FAF8F0]/80">
                  This sample form stays on the page. Staff with an account can
                  sign in above.
                </p>
              </div>
            ) : (
              <form
                className="mt-6 space-y-4"
                onSubmit={(e) => {
                  e.preventDefault();
                  setAdminSent(true);
                }}
              >
                <p className="text-sm text-[#202D27]/80">
                  Preview this form with sample details.
                </p>
                <div>
                  <label
                    htmlFor="comm-name"
                    className="block text-xs font-semibold text-[#202D27]"
                  >
                    Community or development name
                  </label>
                  <input
                    id="comm-name"
                    type="text"
                    required
                    placeholder="e.g. The Greens · Al Samar"
                    className="pio-focus mt-1.5 w-full rounded-xl border border-[#202D27]/20 bg-[#FAF8F0] px-4 py-2.5 text-sm text-[#202D27]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="admin-email"
                    className="block text-xs font-semibold text-[#202D27]"
                  >
                    Administrator email
                  </label>
                  <input
                    id="admin-email"
                    type="email"
                    required
                    placeholder="manager@community.ae"
                    className="pio-focus mt-1.5 w-full rounded-xl border border-[#202D27]/20 bg-[#FAF8F0] px-4 py-2.5 text-sm text-[#202D27]"
                  />
                </div>
                <button
                  type="submit"
                  className="pio-focus pio-btn w-full rounded-full bg-[#202D27] py-3 text-sm font-semibold text-[#FAF8F0] hover:bg-[#214E3A]"
                >
                  Preview community onboarding
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
