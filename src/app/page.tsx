import { GuestOnly } from "@/components/auth/GuestOnly";
import { LandingExperience } from "@/components/landing/LandingExperience";
import landing from "@/data/landing.json";

export default function HomePage() {
  return (
    <GuestOnly>
      <LandingExperience
        description={landing.brand.description}
        features={landing.features}
        workflow={landing.workflow}
        stats={landing.stats}
        testimonials={landing.testimonials}
        trust={landing.trust}
      />
    </GuestOnly>
  );
}
