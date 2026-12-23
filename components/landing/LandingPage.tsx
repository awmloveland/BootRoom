import { FaqAccordion } from '@/components/landing/FaqAccordion'
import { FeatureGrid } from '@/components/landing/FeatureGrid'
import { FeesSection } from '@/components/landing/FeesSection'
import { FinalCta } from '@/components/landing/FinalCta'
import { Hero } from '@/components/landing/Hero'
import { LandingFooter } from '@/components/landing/LandingFooter'
import { LandingHeader } from '@/components/landing/LandingHeader'
import { ResultsSection } from '@/components/landing/ResultsSection'
import { SeasonsSection } from '@/components/landing/SeasonsSection'
import { SetupSteps } from '@/components/landing/SetupSteps'
import { StatsSection } from '@/components/landing/StatsSection'
import { TeamsSection } from '@/components/landing/TeamsSection'

/** Marketing landing page shown at / for signed-out visitors. The features follow an organiser's week. */
export function LandingPage() {
  return (
    <div className="bg-[#060b14] font-grotesk text-[#eaf2ff]">
      <LandingHeader />
      <Hero />
      <FeatureGrid />
      <TeamsSection />
      <ResultsSection />
      <FeesSection />
      <StatsSection />
      <SeasonsSection />
      <SetupSteps />
      <FaqAccordion />
      <FinalCta />
      <LandingFooter />
    </div>
  )
}
