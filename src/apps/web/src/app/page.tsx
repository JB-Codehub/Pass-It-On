import "../features/landing/landing.css";
import { CinematicNav } from "../features/landing/components/CinematicNav";
import { HeroSection } from "../features/landing/components/HeroSection";
import { BrandStatement } from "../features/landing/components/BrandStatement";
import { MarketplacePreview } from "../features/landing/components/MarketplacePreview";
import { SecondLifeJourney } from "../features/landing/components/SecondLifeJourney";
import { TrustSection } from "../features/landing/components/TrustSection";
import { InteractiveDemo } from "../features/landing/components/InteractiveDemo";
import { LocalOffers } from "../features/landing/components/LocalOffers";
import { LocalServices } from "../features/landing/components/LocalServices";
import { CommunityConnection } from "../features/landing/components/CommunityConnection";
import { OnboardingSection } from "../features/landing/components/OnboardingSection";
import { FinalCtaFooter } from "../features/landing/components/FinalCtaFooter";
import { LandingSession } from "../features/landing/session";

export default function IndexPage() {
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
          <MarketplacePreview />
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
