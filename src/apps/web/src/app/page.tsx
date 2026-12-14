import "../features/landing/landing.css";
import { CinematicNav } from "../features/landing/components/CinematicNav";
import { HeroSection } from "../features/landing/components/HeroSection";
import { BrandStatement } from "../features/landing/components/BrandStatement";
import { MarketplacePreview, type PublicListing } from "../features/landing/components/MarketplacePreview";
import { SecondLifeJourney } from "../features/landing/components/SecondLifeJourney";
import { TrustSection } from "../features/landing/components/TrustSection";
import { InteractiveDemo } from "../features/landing/components/InteractiveDemo";
import { LocalOffers } from "../features/landing/components/LocalOffers";
import { LocalServices } from "../features/landing/components/LocalServices";
import { CommunityConnection } from "../features/landing/components/CommunityConnection";
import { OnboardingSection } from "../features/landing/components/OnboardingSection";
import { FinalCtaFooter } from "../features/landing/components/FinalCtaFooter";
import { LandingSession } from "../features/landing/session";

async function publicListings(): Promise<PublicListing[] | null> {
  const origin = process.env.PIO_API_ORIGIN ?? "http://127.0.0.1:3002";
  try {
    const response = await fetch(new URL("/api/v1/catalog/public", origin), {
      cache: "no-store",
      signal: AbortSignal.timeout(3000),
    });
    return response.ok ? (await response.json()).items : null;
  } catch {
    return null;
  }
}

export default async function IndexPage() {
  const products = await publicListings();
  return (
    <div className="pio-landing min-h-screen">
      <a
        href="#content"
        className="pio-focus sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-[#214E3A] focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-[#FAF8F0]"
      >
        Skip to content
      </a>

      <LandingSession>
        <CinematicNav />

        <main id="content" tabIndex={-1}>
          <HeroSection />
          <BrandStatement />
          <MarketplacePreview products={products} />
          <SecondLifeJourney />
          <TrustSection />
          <InteractiveDemo />
          <LocalOffers />
          <LocalServices />
          <CommunityConnection />
          <OnboardingSection />
        </main>

        <FinalCtaFooter />
      </LandingSession>
    </div>
  );
}
