import { useState, useRef } from "react";
import { motion, useScroll, useTransform, useInView } from "framer-motion";
import { Link } from "react-router-dom";
import { ArrowRight, Play, Clock, Zap, TrendingUp } from "lucide-react";
import { DemoModal } from "./DemoModal";
import { LiveDemo } from "./LiveDemo";
import { triggerHaptic } from "@/hooks/use-haptic";
import { HeroVisual } from "./HeroVisual";
import { MagneticButton } from "@/components/ui/magnetic-button";
import { useABTest } from "@/hooks/use-ab-test";

// Animated counter component
function AnimatedNumber({ value, suffix = "" }: { value: number; suffix?: string }) {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true });
  const [displayValue, setDisplayValue] = useState(0);

  useState(() => {
    if (isInView) {
      let start = 0;
      const duration = 2000;
      const increment = value / (duration / 16);
      const timer = setInterval(() => {
        start += increment;
        if (start >= value) {
          setDisplayValue(value);
          clearInterval(timer);
        } else {
          setDisplayValue(Math.floor(start));
        }
      }, 16);
      return () => clearInterval(timer);
    }
  });

  return (
    <span ref={ref} className="tabular-nums">
      {isInView ? displayValue : 0}{suffix}
    </span>
  );
}

export function HeroSection() {
  const [demoOpen, setDemoOpen] = useState(false);
  const containerRef = useRef(null);
  
  // A/B test for headline variants (50/50 split)
  const { isVariantB } = useABTest("hero_headline", 50);
  
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end start"],
  });
  
  const contentOpacity = useTransform(scrollYProgress, [0, 0.6], [1, 0.4]);
  const contentY = useTransform(scrollYProgress, [0, 0.6], [0, 60]);

  const impactMetrics = [
    { value: 10, suffix: "+", label: "Hours Saved Weekly", icon: Clock },
    { value: 3, suffix: "x", label: "More Engagement", icon: TrendingUp },
    { value: 8, suffix: "s", label: "Content in Seconds", icon: Zap },
  ];

  // Headline variants for A/B testing
  const headlines = {
    A: {
      line1: "Stop wasting hours",
      line2: "on social media.",
    },
    B: {
      line1: "Your content.",
      line2: "Done for you.",
    },
  };
  
  const headline = isVariantB ? headlines.B : headlines.A;

  return (
    <section ref={containerRef} className="relative min-h-screen flex items-center justify-center overflow-hidden pt-8 pb-40 md:pt-12 md:pb-48">
      {/* Premium distinctive hero visual */}
      <HeroVisual />

      <motion.div 
        className="container mx-auto px-6 md:px-8"
        style={{ opacity: contentOpacity, y: contentY }}
      >
        <div className="max-w-5xl mx-auto text-center">
          
          {/* Minimal Badge */}
          <motion.div 
            className="flex justify-center mb-8 md:mb-10"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
          >
            <div className="inline-flex items-center gap-2.5 text-foreground/80">
              <motion.div
                className="w-2 h-2 bg-success rounded-full"
                animate={{ opacity: [1, 0.4, 1] }}
                transition={{ duration: 2.5, repeat: Infinity }}
              />
              <span className="uppercase tracking-[0.15em] text-[11px] font-semibold">Used by 2,500+ agents across the U.S.</span>
            </div>
          </motion.div>

          {/* Pain-Point Headline - A/B Tested */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
          >
            <h1 className="text-[2.25rem] sm:text-[3rem] md:text-[4rem] lg:text-[5rem] xl:text-[6rem] leading-[1.05] mb-5 md:mb-8 tracking-[-0.02em] font-medium px-2 sm:px-0">
              <span className="text-foreground block">{headline.line1}</span>
              <span className="text-foreground block">{headline.line2}</span>
            </h1>
          </motion.div>

          {/* Prominent Time-Saving Stat */}
          <motion.div 
            className="flex justify-center mb-6"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, delay: 0.4, ease: [0.16, 1, 0.3, 1] }}
          >
            <div className="inline-flex items-center gap-3 px-5 py-2.5 rounded-full bg-primary/10 border border-primary/20">
              <Clock className="w-5 h-5 text-primary" />
              <span className="text-base md:text-lg font-semibold text-foreground">
                10 minutes to create a week of content
              </span>
            </div>
          </motion.div>

          {/* Clear Value Prop */}
          <motion.p 
            className="text-lg md:text-xl lg:text-2xl text-muted-foreground mb-4 max-w-2xl mx-auto leading-relaxed"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.5, ease: [0.16, 1, 0.3, 1] }}
          >
            AI creates real estate posts, captions, and reels in seconds — automatically.
          </motion.p>

          {/* Benefit Pills */}
          <motion.div
            className="flex flex-wrap justify-center gap-3 mb-10 md:mb-14"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.6, ease: [0.16, 1, 0.3, 1] }}
          >
            {["10+ hrs saved", "3x engagement", "No design skills"].map((benefit, i) => (
              <span 
                key={i}
                className="px-3 py-1.5 sm:px-4 sm:py-2 bg-muted/50 text-muted-foreground text-xs sm:text-sm rounded-full border border-border/50"
              >
                {benefit}
              </span>
            ))}
          </motion.div>

          {/* CTA - Strong Visual Hierarchy */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.7 }}
            className="flex flex-col items-center gap-5 mb-12 md:mb-20"
          >
            <MagneticButton strength={0.12}>
              <Link to="/signup">
                <motion.button
                  className="relative bg-foreground text-background text-base md:text-lg px-12 py-5 rounded-full font-medium inline-flex items-center gap-3 overflow-hidden group"
                  whileHover={{ scale: 1.02, boxShadow: "0 20px 40px -15px hsl(var(--foreground) / 0.3)" }}
                  whileTap={{ scale: 0.98 }}
                  transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                  onClick={() => triggerHaptic('medium')}
                >
                  {/* Shimmer effect on hover */}
                  <motion.div
                    className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full"
                    whileHover={{ translateX: "200%" }}
                    transition={{ duration: 0.8, ease: "easeInOut" }}
                  />
                  <span className="relative z-10">Start creating for free</span>
                  <ArrowRight className="w-5 h-5 relative z-10 group-hover:translate-x-1 transition-transform duration-300" />
                </motion.button>
              </Link>
            </MagneticButton>
            
            <div className="flex items-center gap-5 text-muted-foreground/50 text-sm">
              <motion.button
                onClick={() => {
                  triggerHaptic('light');
                  setDemoOpen(true);
                }}
                className="flex items-center gap-2 hover:text-foreground transition-colors duration-300 group"
                whileHover={{ scale: 1.02 }}
              >
                <motion.div 
                  className="w-8 h-8 rounded-full border border-current flex items-center justify-center group-hover:bg-foreground group-hover:text-background transition-all duration-300"
                >
                  <Play className="w-3 h-3 ml-0.5" />
                </motion.div>
                <span>Watch demo</span>
              </motion.button>
              <span className="text-muted-foreground/20">|</span>
              <span>No credit card</span>
            </div>
          </motion.div>


          {/* Live Demo - Maximum Breathing Room */}
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, delay: 1.1, ease: [0.16, 1, 0.3, 1] }}
            className="relative mt-32"
          >
            <div className="absolute inset-0 bg-primary/5 blur-[100px] rounded-full -z-10" />
            <LiveDemo />
          </motion.div>
        </div>
      </motion.div>

      <DemoModal open={demoOpen} onOpenChange={setDemoOpen} />
    </section>
  );
}
