import { motion, useScroll, useTransform } from "framer-motion";
import { Link } from "react-router-dom";
import { Zap, ArrowRight } from "lucide-react";
import { useRef } from "react";
import { ScrollReveal } from "./ScrollReveal";
import { MagneticButton, RippleButton } from "@/components/ui/magnetic-button";
import { CharacterReveal } from "@/components/ui/text-reveal";

export function CTASection() {
  const containerRef = useRef(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start end", "end start"],
  });
  
  const scale = useTransform(scrollYProgress, [0, 0.5], [0.9, 1]);
  const opacity = useTransform(scrollYProgress, [0, 0.3], [0.5, 1]);

  return (
    <section ref={containerRef} className="py-32 md:py-40 relative overflow-hidden">
      {/* Background blur effects */}
      <motion.div
        className="absolute -top-40 -left-40 w-80 h-80 rounded-full blur-[120px] opacity-30"
        style={{ background: "hsl(var(--primary))" }}
        animate={{ scale: [1, 1.2, 1], x: [-20, 20, -20] }}
        transition={{ duration: 10, repeat: Infinity }}
      />
      <motion.div
        className="absolute -bottom-40 -right-40 w-80 h-80 rounded-full blur-[120px] opacity-25"
        style={{ background: "hsl(var(--accent))" }}
        animate={{ scale: [1.2, 1, 1.2], x: [20, -20, 20] }}
        transition={{ duration: 12, repeat: Infinity }}
      />

      <div className="container mx-auto px-4 relative z-10">
        <motion.div
          style={{ scale, opacity }}
          className="max-w-3xl mx-auto"
        >
          {/* CTA Card */}
          <ScrollReveal y={60} scale blur>
            <div className="relative rounded-[2rem] p-10 md:p-16 text-center overflow-hidden">
            {/* Gradient Background */}
            <div className="absolute inset-0 bg-gradient-to-br from-primary via-primary to-purple rounded-[2rem]" />
            
            {/* Subtle grid pattern */}
            <div 
              className="absolute inset-0 opacity-[0.05]"
              style={{
                backgroundImage: `linear-gradient(white 1px, transparent 1px),
                                 linear-gradient(90deg, white 1px, transparent 1px)`,
                backgroundSize: "40px 40px",
              }}
            />
            
            {/* Animated Glow */}
            <motion.div
              animate={{ scale: [1, 1.3, 1], opacity: [0.2, 0.4, 0.2] }}
              transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
              className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-white/20 rounded-full blur-[100px]"
            />

            <div className="relative z-10">
              <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold text-white mb-5">
                <CharacterReveal 
                  text="Ready to grow?" 
                  delay={0.2}
                  staggerDelay={0.03}
                />
              </h2>

              <motion.p
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.4 }}
                className="text-xl md:text-2xl text-white/80 mb-10 font-light"
              >
                Start free. We post tomorrow.
              </motion.p>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.5 }}
              >
                <MagneticButton strength={0.25}>
                  <Link to="/signup">
                    <RippleButton
                      className="bg-white text-primary hover:bg-white/95 shadow-2xl group text-lg px-12 py-4 font-semibold rounded-xl inline-flex items-center transition-all duration-300 hover:shadow-[0_20px_60px_rgba(255,255,255,0.3)]"
                      rippleColor="hsl(var(--primary) / 0.3)"
                    >
                      <Zap className="w-5 h-5 mr-2" />
                      Get Started Free
                      <ArrowRight className="w-5 h-5 ml-2 group-hover:translate-x-1 transition-transform" />
                    </RippleButton>
                  </Link>
                </MagneticButton>
              </motion.div>

              <motion.p
                initial={{ opacity: 0 }}
                whileInView={{ opacity: 1 }}
                viewport={{ once: true }}
                transition={{ delay: 0.6 }}
                className="text-sm text-white/50 mt-8"
              >
                No credit card required · 7-day trial · Cancel anytime
              </motion.p>
            </div>
            </div>
          </ScrollReveal>
        </motion.div>
      </div>
    </section>
  );
}
