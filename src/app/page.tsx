'use client';

import {
  Navbar,
  HeroSection,
  HowItWorks,
  Features,
  Security,
  CTA,
  Footer,
} from '@/components/landing';

export default function LandingPage() {
  return (
    <main className="min-h-screen">
      <Navbar />
      <HeroSection />
      <HowItWorks />
      <Features />
      <Security />
      <CTA />
      <Footer />
    </main>
  );
}
