import { motion } from "framer-motion";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { 
  Lightbulb, 
  Wand2, 
  Eye, 
  CalendarCheck,
  ArrowRight,
  Sparkles
} from "lucide-react";
import { ScrollReveal, StaggerContainer, staggerItemVariants } from "./ScrollReveal";

const steps = [
  {
    number: "1",
    icon: Lightbulb,
    title: "Pick Media",
    description: "Choose from AI-generated images or your personal library.",
    color: "from-accent/20 to-accent/5",
    iconBg: "bg-accent",
  },
  {
    number: "2",
    icon: Wand2,
    title: "Enter Prompt",
    description: "Just one sentence describing what you want to post about.",
    color: "from-primary/20 to-primary/5",
    iconBg: "bg-primary",
  },
  {
    number: "3",
    icon: Eye,
    title: "Choose Caption",
    description: "Pick from 5 unique AI-generated caption options.",
    color: "from-success/20 to-success/5",
    iconBg: "bg-success",
  },
  {
    number: "4",
    icon: CalendarCheck,
    title: "Post It",
    description: "Publish now or schedule for later across all platforms.",
    color: "from-info/20 to-info/5",
    iconBg: "bg-info",
  },
];

export function ProcessSection() {
  return (
    <section id="how-it-works" className="py-24 md:py-36 relative overflow-hidden bg-muted/30">
      {/* Subtle mesh gradient */}
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-secondary/10 to-transparent" />
      <motion.div 
        className="absolute top-1/4 left-1/4 w-80 h-80 rounded-full blur-[120px] opacity-20 bg-primary"
        animate={{ scale: [1, 1.2, 1], opacity: [0.15, 0.25, 0.15] }}
        transition={{ duration: 8, repeat: Infinity }}
      />
      <motion.div 
        className="absolute bottom-1/4 right-1/4 w-80 h-80 rounded-full blur-[120px] opacity-20 bg-accent"
        animate={{ scale: [1, 1.2, 1], opacity: [0.15, 0.25, 0.15] }}
        transition={{ duration: 10, repeat: Infinity }}
      />

      <div className="container mx-auto px-4 relative z-10">
        {/* Section Header */}
        <ScrollReveal y={40} blur className="text-center mb-16 md:mb-20">
          <motion.div 
            className="inline-flex items-center gap-2 bg-primary/10 text-primary font-semibold text-sm uppercase tracking-wider px-5 py-2.5 rounded-full border border-primary/20 mb-6"
            whileHover={{ scale: 1.02 }}
          >
            <Sparkles className="w-4 h-4" />
            How It Works
          </motion.div>
          <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold mb-6 leading-tight">
            Content Ready in{" "}
            <span className="text-gradient-accent">Under 1 Minute</span>
          </h2>
          <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            Four simple steps. No design skills needed.
          </p>
        </ScrollReveal>

        {/* Steps Grid */}
        <StaggerContainer 
          className="grid md:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6 max-w-6xl mx-auto"
          staggerDelay={0.1}
        >
          {steps.map((step, index) => (
            <motion.div 
              key={index} 
              variants={staggerItemVariants} 
              className="relative group"
            >
              <motion.div
                whileHover={{ y: -8, scale: 1.02 }}
                transition={{ type: "spring", stiffness: 400, damping: 20 }}
              >
                <div className={`h-full bg-gradient-to-b ${step.color} border border-border/50 rounded-2xl md:rounded-3xl p-6 md:p-8 group-hover:border-primary/30 transition-all duration-300`}>
                  {/* Step Icon */}
                  <motion.div 
                    className={`w-14 h-14 ${step.iconBg} rounded-2xl flex items-center justify-center mb-5 shadow-lg`}
                    whileHover={{ rotate: 10, scale: 1.1 }}
                    transition={{ type: "spring", stiffness: 400 }}
                  >
                    <step.icon className="w-7 h-7 text-primary-foreground" />
                  </motion.div>
                  
                  {/* Step Number */}
                  <div className="mb-3">
                    <span className="text-sm font-bold text-primary">Step {step.number}</span>
                  </div>
                  
                  <h3 className="text-xl font-bold text-foreground mb-2">
                    {step.title}
                  </h3>
                  
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {step.description}
                  </p>
                </div>
              </motion.div>
              
              {/* Arrow connector (hidden on last item and mobile) */}
              {index < steps.length - 1 && (
                <motion.div 
                  className="hidden lg:flex absolute top-1/2 -right-3 -translate-y-1/2 z-10"
                  initial={{ opacity: 0, x: -10 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: 0.5 + index * 0.1 }}
                >
                  <div className="w-6 h-6 rounded-full bg-primary/20 flex items-center justify-center">
                    <ArrowRight className="w-3 h-3 text-primary" />
                  </div>
                </motion.div>
              )}
              
              {/* Glow on hover */}
              <div className="absolute inset-0 rounded-2xl md:rounded-3xl bg-primary/10 blur-xl opacity-0 group-hover:opacity-50 transition-opacity -z-10" />
            </motion.div>
          ))}
        </StaggerContainer>
      </div>
    </section>
  );
}
