import { motion, useInView } from 'framer-motion';
import { useRef, useState, useEffect } from 'react';
import { ScrollReveal } from './ScrollReveal';
import { Users, FileText, TrendingUp, Clock, Sparkles } from 'lucide-react';

// Enhanced animated counter with easing
function AnimatedCounter({ end, suffix = '', duration = 2.5 }: { end: number; suffix?: string; duration?: number }) {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-100px" });
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!isInView) return;
    
    let startTime: number;
    let animationFrame: number;
    
    const animate = (timestamp: number) => {
      if (!startTime) startTime = timestamp;
      const progress = Math.min((timestamp - startTime) / (duration * 1000), 1);
      
      // Easing function for smooth deceleration
      const easeOut = 1 - Math.pow(1 - progress, 3);
      setCount(Math.floor(easeOut * end));
      
      if (progress < 1) {
        animationFrame = requestAnimationFrame(animate);
      }
    };
    
    animationFrame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animationFrame);
  }, [isInView, end, duration]);

  return (
    <span ref={ref} className="tabular-nums">
      {count.toLocaleString()}{suffix}
    </span>
  );
}

const stats = [
  {
    value: 10000,
    suffix: '+',
    label: 'Posts Created',
    sublabel: 'by real estate agents',
    icon: FileText,
    color: 'from-primary/20 to-primary/5',
    iconBg: 'bg-primary/20',
    iconColor: 'text-primary',
  },
  {
    value: 2500,
    suffix: '+',
    label: 'Agents Trust RealTora',
    sublabel: 'and growing daily',
    icon: Users,
    color: 'from-accent/20 to-accent/5',
    iconBg: 'bg-accent/20',
    iconColor: 'text-accent',
  },
  {
    value: 95,
    suffix: '%',
    label: 'Time Saved',
    sublabel: 'on content creation',
    icon: Clock,
    color: 'from-success/20 to-success/5',
    iconBg: 'bg-success/20',
    iconColor: 'text-success',
  },
  {
    value: 3,
    suffix: 'x',
    label: 'More Engagement',
    sublabel: 'vs. manual posting',
    icon: TrendingUp,
    color: 'from-purple/20 to-purple/5',
    iconBg: 'bg-purple/20',
    iconColor: 'text-purple',
  },
];

export function StatsSection() {
  return (
    <section className="py-20 md:py-32 relative overflow-hidden">
      {/* Subtle gradient background */}
      <div className="absolute inset-0 bg-gradient-to-b from-background via-card/30 to-background" />
      
      {/* Floating orbs for depth */}
      <motion.div 
        className="absolute top-20 left-1/4 w-64 h-64 bg-primary/5 rounded-full blur-[100px]"
        animate={{ y: [0, 30, 0], opacity: [0.3, 0.5, 0.3] }}
        transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div 
        className="absolute bottom-20 right-1/4 w-80 h-80 bg-accent/5 rounded-full blur-[100px]"
        animate={{ y: [0, -30, 0], opacity: [0.3, 0.5, 0.3] }}
        transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
      />
      
      <div className="container mx-auto px-4 relative z-10">
        <ScrollReveal>
          <div className="text-center mb-16">
            <motion.div 
              className="inline-flex items-center gap-2 bg-primary/10 text-primary font-semibold text-sm uppercase tracking-wider px-5 py-2.5 rounded-full border border-primary/20 mb-6"
              whileHover={{ scale: 1.02 }}
            >
              <Sparkles className="w-4 h-4" />
              Trusted by Top Agents
            </motion.div>
            <h2 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold text-foreground leading-tight">
              Results That <span className="text-gradient-hero">Speak</span>
            </h2>
            <p className="text-lg text-muted-foreground mt-4 max-w-xl mx-auto">
              Real metrics from agents using AI-powered social media
            </p>
          </div>
        </ScrollReveal>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
          {stats.map((stat, index) => (
            <ScrollReveal key={stat.label} delay={index * 0.1}>
              <motion.div
                className="relative group h-full"
                whileHover={{ y: -6, scale: 1.02 }}
                transition={{ type: 'spring', stiffness: 300, damping: 20 }}
              >
                <div className={`h-full bg-gradient-to-b ${stat.color} border border-border/50 rounded-2xl md:rounded-3xl p-5 md:p-8 text-center backdrop-blur-sm group-hover:border-primary/30 transition-all duration-300`}>
                  {/* Icon */}
                  <motion.div 
                    className={`inline-flex items-center justify-center w-12 h-12 md:w-14 md:h-14 rounded-xl md:rounded-2xl ${stat.iconBg} ${stat.iconColor} mb-4 md:mb-5`}
                    whileHover={{ rotate: [0, -10, 10, 0], scale: 1.1 }}
                    transition={{ duration: 0.4 }}
                  >
                    <stat.icon className="w-6 h-6 md:w-7 md:h-7" />
                  </motion.div>
                  
                  {/* Number */}
                  <div className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-extrabold text-foreground mb-2 tracking-tight">
                    <AnimatedCounter end={stat.value} suffix={stat.suffix} duration={2 + index * 0.3} />
                  </div>
                  
                  {/* Label */}
                  <p className="text-foreground font-semibold text-sm md:text-base mb-1">
                    {stat.label}
                  </p>
                  <p className="text-muted-foreground text-xs md:text-sm">
                    {stat.sublabel}
                  </p>
                </div>
                
                {/* Glow effect on hover */}
                <div className="absolute inset-0 rounded-2xl md:rounded-3xl bg-primary/15 blur-2xl opacity-0 group-hover:opacity-60 transition-opacity duration-500 -z-10" />
              </motion.div>
            </ScrollReveal>
          ))}
        </div>
      </div>
    </section>
  );
}
