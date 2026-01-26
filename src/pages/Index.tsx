import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Navbar } from "@/components/landing/Navbar";
import { UrgencyBanner } from "@/components/landing/UrgencyBanner";
import { HeroSection } from "@/components/landing/HeroSection";
import { TrustLogosSection } from "@/components/landing/TrustLogosSection";
import { ReplacesSection } from "@/components/landing/ReplacesSection";
import { StatsSection } from "@/components/landing/StatsSection";
import { ProcessSection } from "@/components/landing/ProcessSection";
import { FeaturesSection } from "@/components/landing/FeaturesSection";
import { EmpoweringSection } from "@/components/landing/EmpoweringSection";
import { TestimonialsSection } from "@/components/landing/TestimonialsSection";
import { PricingSection } from "@/components/landing/PricingSection";
import { FAQSection } from "@/components/landing/FAQSection";
import { CTASection } from "@/components/landing/CTASection";
import { Footer } from "@/components/landing/Footer";

const Index = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [bannerVisible, setBannerVisible] = useState(true);

  // Handle scroll to section when navigating from other pages
  useEffect(() => {
    const state = location.state as { scrollTo?: string } | null;
    if (!state?.scrollTo) return;

    const timeoutId = window.setTimeout(() => {
      const element = document.getElementById(state.scrollTo!);
      if (element) {
        const offsetTop = element.offsetTop - 80;
        window.scrollTo({ top: offsetTop, behavior: "smooth" });
      }

      // Clear router state safely
      navigate("/", { replace: true, state: null });
    }, 100);

    return () => window.clearTimeout(timeoutId);
  }, [location.state, navigate]);

  return (
    <div
      className={`min-h-screen bg-background transition-all duration-300 ${
        bannerVisible ? "pt-[104px]" : "pt-16"
      }`}
    >
      <UrgencyBanner onVisibilityChange={setBannerVisible} />
      <Navbar bannerVisible={bannerVisible} />
      <main>
        {/* 8 Core Sections + Trust Logos */}
        <HeroSection />
        <TrustLogosSection />
        <ReplacesSection />
        <StatsSection />
        <ProcessSection />
        <FeaturesSection />
        <EmpoweringSection />
        <TestimonialsSection />
        <PricingSection />
        <FAQSection />
        <CTASection />
      </main>
      <Footer />
    </div>
  );
};

export default Index;
