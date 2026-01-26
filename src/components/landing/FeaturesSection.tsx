import { motion } from "framer-motion";
import { 
  Video, 
  Instagram,
  Facebook,
  Sparkles,
  Clock,
  Palette,
  Zap,
  TrendingUp,
} from "lucide-react";
import { ScrollReveal, StaggerContainer, staggerItemVariants } from "./ScrollReveal";

const platforms = [
  { icon: Instagram, color: "from-pink-500 to-purple-500" },
  { icon: Facebook, color: "from-blue-500 to-blue-600" },
  { icon: Video, color: "from-foreground to-foreground" },
];

const features = [
  { icon: Zap, title: "Daily Posts", desc: "Automatic" },
  { icon: Sparkles, title: "AI Reels", desc: "Professional" },
  { icon: Clock, title: "Best Times", desc: "Optimized" },
  { icon: Palette, title: "Your Brand", desc: "Consistent" },
  { icon: TrendingUp, title: "Growth", desc: "Guaranteed" },
];

export function FeaturesSection() {
  return (
    <section id="features" className="py-32 md:py-40 relative overflow-hidden">
      {/* Background accent */}
      <div className="absolute inset-0 bg-mesh opacity-50" />
      
      <div className="container mx-auto px-4 relative z-10">
        {/* Platforms */}
        <ScrollReveal y={40}>
          <div className="flex justify-center gap-6 mb-20">
            {platforms.map((platform, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, scale: 0.5, y: 20 }}
                whileInView={{ opacity: 1, scale: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ 
                  delay: i * 0.15, 
                  duration: 0.5,
                  ease: [0.25, 0.4, 0.25, 1],
                }}
                whileHover={{ scale: 1.15, y: -8, rotate: 5 }}
                className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${platform.color} flex items-center justify-center shadow-lg`}
              >
                <platform.icon className="w-7 h-7 text-white" />
              </motion.div>
            ))}
          </div>
        </ScrollReveal>

        {/* Main Title */}
        <ScrollReveal y={50} blur>
          <div className="text-center mb-20">
            <h2 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold mb-5">
              Your <span className="text-gradient-accent">AI Marketing Team</span>
            </h2>
            <p className="text-lg md:text-xl text-muted-foreground max-w-md mx-auto">
              Works 24/7. Costs less than coffee.
            </p>
          </div>
        </ScrollReveal>

        {/* Features Grid - Visual cards */}
        <StaggerContainer className="flex flex-wrap justify-center gap-4 max-w-3xl mx-auto" staggerDelay={0.08}>
          {features.map((feature, i) => (
            <motion.div
              key={i}
              variants={staggerItemVariants}
              whileHover={{ scale: 1.08, y: -6 }}
              transition={{ type: "spring", stiffness: 400, damping: 17 }}
              className="glass-card px-6 py-5 rounded-2xl cursor-default group"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-primary flex items-center justify-center group-hover:shadow-glow transition-all duration-300">
                  <feature.icon className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3 className="font-semibold text-foreground">{feature.title}</h3>
                  <p className="text-sm text-muted-foreground">{feature.desc}</p>
                </div>
              </div>
            </motion.div>
          ))}
        </StaggerContainer>

        {/* Social Proof */}
        <ScrollReveal delay={0.3} y={20}>
          <p className="text-center text-sm text-muted-foreground mt-16">
            Trusted by 2,500+ real estate agents
          </p>
        </ScrollReveal>
      </div>
    </section>
  );
}
