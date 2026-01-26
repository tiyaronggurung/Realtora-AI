import { motion } from "framer-motion";
import { 
  Sparkles, 
  Calendar, 
  BarChart3, 
  Lightbulb,
  RefreshCcw,
  Clock,
  Link2,
  Palette,
  Target,
} from "lucide-react";
import { ScrollReveal, StaggerContainer, staggerItemVariants } from "./ScrollReveal";

const capabilities = [
  { 
    verb: "Generate", 
    title: "We Generate Content",
    description: "Create ready-to-publish posts automatically using your brand's voice, local market, and goals.",
    icon: Sparkles,
    color: "from-primary to-accent",
  },
  { 
    verb: "Repurpose", 
    title: "We Repurpose Content",
    description: "Turn listing photos into carousels, market data into reels, and ideas into multi-platform posts.",
    icon: RefreshCcw,
    color: "from-accent to-primary",
  },
  { 
    verb: "Schedule", 
    title: "We Auto Schedule",
    description: "Post at the right time automatically to stay consistent without manual planning.",
    icon: Clock,
    color: "from-success to-success/70",
  },
  { 
    verb: "Analyze", 
    title: "We Analyze",
    description: "Track the performance of your posts and see what's driving leads and engagement.",
    icon: BarChart3,
    color: "from-info to-info/70",
  },
  { 
    verb: "Strategize", 
    title: "We Strategize",
    description: "Get weekly content ideas based on your listings, market trends, and what's working.",
    icon: Target,
    color: "from-warning to-warning/70",
  },
  { 
    verb: "Plan", 
    title: "We Plan",
    description: "Organize your weekly posts with a smart calendar that keeps you consistent.",
    icon: Calendar,
    color: "from-primary/80 to-accent/80",
  },
  { 
    verb: "Integrate", 
    title: "We Integrate",
    description: "Connect Instagram, Facebook, and TikTok to streamline your entire content workflow.",
    icon: Link2,
    color: "from-accent/80 to-primary/80",
  },
  { 
    verb: "Brand", 
    title: "We Speak Your Brand",
    description: "Define your voice, colors, and style to guide all your content creation automatically.",
    icon: Palette,
    color: "from-primary to-primary/60",
  },
  { 
    verb: "Ideate", 
    title: "We Create Ideas",
    description: "Get ongoing content suggestions tailored to your listings, market, and audience.",
    icon: Lightbulb,
    color: "from-warning/80 to-accent/80",
  },
];

const calmEasing = [0.16, 1, 0.3, 1];

export function EmpoweringSection() {
  return (
    <section className="py-24 md:py-32 relative overflow-hidden bg-gradient-to-b from-background via-secondary/30 to-background">
      {/* Background accents */}
      <div className="absolute inset-0 bg-mesh opacity-30" />
      <div className="absolute top-0 left-1/4 w-96 h-96 bg-primary/5 rounded-full blur-3xl" />
      <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-accent/5 rounded-full blur-3xl" />
      
      <div className="container mx-auto px-4 relative z-10">
        {/* Header */}
        <ScrollReveal y={40} blur>
          <div className="text-center mb-16 md:mb-20">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5 }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary text-sm font-medium mb-6"
            >
              <Sparkles className="w-4 h-4" />
              Empowering You
            </motion.div>
            
            <h2 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold mb-6">
              Run Your Socials Like You've Got a{" "}
              <span className="text-gradient-accent">Whole Team Behind You</span>
            </h2>
            
            <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto">
              Discover the full set of features designed to help you grow your business and stay consistent.
            </p>
          </div>
        </ScrollReveal>

        {/* Capabilities Grid */}
        <StaggerContainer 
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6 max-w-6xl mx-auto" 
          staggerDelay={0.06}
        >
          {capabilities.map((capability, i) => (
            <motion.div
              key={capability.verb}
              variants={staggerItemVariants}
              whileHover={{ y: -8, scale: 1.02 }}
              transition={{ type: "spring", stiffness: 300, damping: 20 }}
              className="group relative"
            >
              <div className="glass-card p-6 md:p-8 rounded-2xl h-full border border-border/50 hover:border-primary/30 transition-all duration-500 overflow-hidden">
                {/* Gradient accent on hover */}
                <div className={`absolute inset-0 bg-gradient-to-br ${capability.color} opacity-0 group-hover:opacity-5 transition-opacity duration-500`} />
                
                {/* Icon */}
                <motion.div 
                  className={`w-12 h-12 rounded-xl bg-gradient-to-br ${capability.color} flex items-center justify-center mb-4 shadow-lg group-hover:shadow-glow transition-all duration-300`}
                  whileHover={{ rotate: 5, scale: 1.1 }}
                >
                  <capability.icon className="w-6 h-6 text-white" />
                </motion.div>
                
                {/* Content */}
                <h3 className="text-lg font-bold text-foreground mb-2 group-hover:text-primary transition-colors">
                  {capability.title}
                </h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {capability.description}
                </p>
              </div>
            </motion.div>
          ))}
        </StaggerContainer>

        {/* Bottom CTA hint */}
        <ScrollReveal delay={0.4} y={20}>
          <motion.p 
            className="text-center text-sm text-muted-foreground mt-12 md:mt-16"
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
          >
            All features included in every plan • No hidden fees
          </motion.p>
        </ScrollReveal>
      </div>
    </section>
  );
}
