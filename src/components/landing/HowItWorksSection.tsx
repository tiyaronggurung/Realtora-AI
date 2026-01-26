import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { Zap, ArrowRight } from "lucide-react";

const steps = [
  { num: "01", title: "Pick Media", desc: "AI or Library" },
  { num: "02", title: "Enter Prompt", desc: "One sentence" },
  { num: "03", title: "Choose Caption", desc: "5 AI options" },
  { num: "04", title: "Post It", desc: "Now or scheduled" },
];

export function HowItWorksSection() {
  return (
    <section id="how-it-works" className="py-32 md:py-40 relative overflow-hidden">
      {/* Gradient background */}
      <div className="absolute inset-0 bg-gradient-to-b from-card via-primary/5 to-card" />
      
      {/* Glow effect */}
      <motion.div
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[400px] rounded-full blur-[150px] opacity-20"
        style={{ background: "radial-gradient(circle, hsl(217 91% 60%) 0%, transparent 70%)" }}
      />

      <div className="container mx-auto px-4 relative z-10">
        <div className="max-w-3xl mx-auto text-center">
          
          {/* Title */}
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-4xl md:text-5xl lg:text-6xl font-bold mb-16"
          >
            <span className="text-foreground">Setup in</span>{" "}
            <span className="text-gradient-hero">2 Minutes</span>
          </motion.h2>

          {/* Steps */}
          <div className="flex flex-col md:flex-row items-center justify-center gap-6 md:gap-4 mb-16">
            {steps.map((step, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.15 }}
                className="flex items-center gap-4"
              >
                <motion.div
                  whileHover={{ scale: 1.05 }}
                  className="relative"
                >
                  <div className="w-20 h-20 md:w-24 md:h-24 rounded-2xl bg-gradient-card border border-border/50 flex flex-col items-center justify-center gap-0.5 shadow-card hover:shadow-card-hover transition-shadow">
                    <span className="text-xs font-mono text-primary">{step.num}</span>
                    <span className="font-bold text-white text-sm">{step.title}</span>
                    <span className="text-[10px] text-white/70 font-medium">{step.desc}</span>
                  </div>
                </motion.div>
                
                {/* Arrow between steps */}
                {i < steps.length - 1 && (
                  <ArrowRight className="hidden md:block w-5 h-5 text-muted-foreground/50" />
                )}
              </motion.div>
            ))}
          </div>

          {/* CTA */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.4 }}
          >
            <Link to="/signup">
              <Button 
                size="xl" 
                className="bg-gradient-primary text-white hover:opacity-90 shadow-glow group"
              >
                <Zap className="w-5 h-5 mr-2" />
                Start Now — Posts Tomorrow
                <ArrowRight className="w-5 h-5 ml-2 group-hover:translate-x-1 transition-transform" />
              </Button>
            </Link>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
