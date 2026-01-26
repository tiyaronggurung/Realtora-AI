import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import useEmblaCarousel from "embla-carousel-react";
import Autoplay from "embla-carousel-autoplay";
import { ChevronLeft, ChevronRight } from "lucide-react";

const testimonials = [
  {
    name: "Sarah Mitchell",
    title: "Luxury Real Estate Agent",
    location: "Beverly Hills, CA",
    image: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=400&h=400&fit=crop&crop=face",
    quote: "I used to spend 10 hours a week on social media. Now I spend 15 minutes. My engagement is up 300% and I've closed 4 deals directly from Instagram leads.",
    metric: "300%",
    metricLabel: "engagement increase",
  },
  {
    name: "Michael Chen",
    title: "Broker & Team Lead",
    location: "Miami, FL",
    image: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&h=400&fit=crop&crop=face",
    quote: "The AI understands real estate. It creates content that actually resonates with buyers and sellers. My team of 8 agents all use it now.",
    metric: "8",
    metricLabel: "agents using daily",
  },
  {
    name: "Jennifer Torres",
    title: "First-Year Agent",
    location: "Austin, TX",
    image: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=400&h=400&fit=crop&crop=face",
    quote: "As a new agent, I had no idea how to market myself. This tool gave me a professional presence from day one. Got my first listing from a TikTok the AI created!",
    metric: "1st",
    metricLabel: "listing from AI content",
  },
  {
    name: "David Rodriguez",
    title: "Commercial Real Estate",
    location: "New York, NY",
    image: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=400&h=400&fit=crop&crop=face",
    quote: "I was skeptical about AI for B2B content, but the market reports it generates are incredible. LinkedIn engagement went through the roof.",
    metric: "5x",
    metricLabel: "LinkedIn reach",
  },
  {
    name: "Amanda Foster",
    title: "Real Estate Team Owner",
    location: "Denver, CO",
    image: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=400&h=400&fit=crop&crop=face",
    quote: "Running a team of 12 agents, consistency was impossible. Now everyone posts daily with on-brand content. Our social presence is unmatched in our market.",
    metric: "12",
    metricLabel: "agents posting daily",
  },
];

export function TestimonialsSection() {
  const [activeIndex, setActiveIndex] = useState(0);
  
  const [emblaRef, emblaApi] = useEmblaCarousel(
    { 
      loop: true, 
      align: "center",
      skipSnaps: false,
    },
    [Autoplay({ delay: 6000, stopOnInteraction: false, stopOnMouseEnter: true })]
  );

  const scrollPrev = useCallback(() => emblaApi?.scrollPrev(), [emblaApi]);
  const scrollNext = useCallback(() => emblaApi?.scrollNext(), [emblaApi]);

  const onSelect = useCallback(() => {
    if (!emblaApi) return;
    setActiveIndex(emblaApi.selectedScrollSnap());
  }, [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return;
    onSelect();
    emblaApi.on("select", onSelect);
    return () => {
      emblaApi.off("select", onSelect);
    };
  }, [emblaApi, onSelect]);

  return (
    <section className="py-32 md:py-40 overflow-hidden bg-muted/30 relative">
      {/* Floating Metric Badges - Positioned around section */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {/* Top-left badge */}
        <motion.div
          initial={{ opacity: 0, x: -20, y: 20 }}
          whileInView={{ opacity: 1, x: 0, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="absolute top-24 left-[5%] lg:left-[10%] hidden md:block"
        >
          <div className="bg-background/95 backdrop-blur-sm border border-border/50 rounded-2xl px-5 py-4 shadow-lg">
            <div className="text-3xl lg:text-4xl font-semibold text-primary">300%</div>
            <div className="text-xs text-muted-foreground uppercase tracking-wider">avg. engagement boost</div>
          </div>
        </motion.div>

        {/* Top-right badge */}
        <motion.div
          initial={{ opacity: 0, x: 20, y: 20 }}
          whileInView={{ opacity: 1, x: 0, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8, delay: 0.4, ease: [0.16, 1, 0.3, 1] }}
          className="absolute top-32 right-[5%] lg:right-[10%] hidden md:block"
        >
          <div className="bg-background/95 backdrop-blur-sm border border-border/50 rounded-2xl px-5 py-4 shadow-lg">
            <div className="text-3xl lg:text-4xl font-semibold text-foreground">10hrs</div>
            <div className="text-xs text-muted-foreground uppercase tracking-wider">saved per week</div>
          </div>
        </motion.div>

        {/* Bottom-left badge */}
        <motion.div
          initial={{ opacity: 0, x: -20, y: -20 }}
          whileInView={{ opacity: 1, x: 0, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8, delay: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="absolute bottom-40 left-[8%] lg:left-[12%] hidden lg:block"
        >
          <div className="bg-background/95 backdrop-blur-sm border border-border/50 rounded-2xl px-5 py-4 shadow-lg">
            <div className="text-3xl lg:text-4xl font-semibold text-foreground">2,500+</div>
            <div className="text-xs text-muted-foreground uppercase tracking-wider">agents trust us</div>
          </div>
        </motion.div>

        {/* Bottom-right badge */}
        <motion.div
          initial={{ opacity: 0, x: 20, y: -20 }}
          whileInView={{ opacity: 1, x: 0, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8, delay: 0.8, ease: [0.16, 1, 0.3, 1] }}
          className="absolute bottom-48 right-[8%] lg:right-[12%] hidden lg:block"
        >
          <div className="bg-background/95 backdrop-blur-sm border border-border/50 rounded-2xl px-5 py-4 shadow-lg">
            <div className="text-3xl lg:text-4xl font-semibold text-primary">5x</div>
            <div className="text-xs text-muted-foreground uppercase tracking-wider">more reach</div>
          </div>
        </motion.div>
      </div>

      <div className="container mx-auto px-6 md:px-8 relative z-10">
        {/* Section Header - Minimal Alven style */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          className="text-center mb-20"
        >
          <p className="text-sm uppercase tracking-[0.2em] text-muted-foreground/60 mb-6">
            Testimonials
          </p>
          <h2 className="text-4xl md:text-5xl lg:text-6xl font-normal tracking-tight">
            Trusted by top agents
          </h2>
        </motion.div>

        {/* Featured Testimonial - Large format */}
        <div className="max-w-5xl mx-auto">
          <div className="overflow-hidden" ref={emblaRef}>
            <div className="flex">
              {testimonials.map((testimonial, index) => (
                <div 
                  key={index} 
                  className="flex-[0_0_100%] min-w-0 px-4"
                >
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: activeIndex === index ? 1 : 0.3 }}
                    transition={{ duration: 0.5 }}
                    className="grid md:grid-cols-2 gap-8 md:gap-16 items-center"
                  >
                    {/* Large Photo */}
                    <motion.div
                      initial={{ opacity: 0, scale: 0.95 }}
                      whileInView={{ opacity: 1, scale: 1 }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
                      className="relative aspect-[4/5] max-w-[280px] sm:max-w-sm mx-auto md:mx-0"
                    >
                      <div className="absolute inset-0 bg-gradient-to-br from-primary/10 to-accent/10 rounded-2xl -rotate-3" />
                      <img
                        src={testimonial.image}
                        alt={testimonial.name}
                        className="relative w-full h-full object-cover rounded-2xl shadow-2xl"
                      />
                      {/* Metric badge overlay */}
                      <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ delay: 0.3, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                        className="absolute -bottom-4 -right-4 sm:-bottom-6 sm:-right-6 bg-foreground text-background px-4 py-3 sm:px-6 sm:py-4 rounded-xl shadow-xl"
                      >
                        <div className="text-2xl sm:text-3xl font-light">{testimonial.metric}</div>
                        <div className="text-[10px] sm:text-xs uppercase tracking-wider opacity-70">{testimonial.metricLabel}</div>
                      </motion.div>
                    </motion.div>

                    {/* Quote Content */}
                    <motion.div
                      initial={{ opacity: 0, x: 20 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: true }}
                      transition={{ delay: 0.2, duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
                      className="text-center md:text-left"
                    >
                      {/* Elegant opening quote */}
                      <span className="text-5xl sm:text-7xl md:text-8xl font-serif text-primary/20 leading-none block -mb-6 sm:-mb-8 md:-mb-12">
                        "
                      </span>
                      
                      {/* Quote text - elegant serif styling */}
                      <blockquote className="text-lg sm:text-xl md:text-2xl lg:text-3xl font-light leading-relaxed text-foreground/90 mb-6 sm:mb-8">
                        {testimonial.quote}
                      </blockquote>

                      {/* Author info */}
                      <div className="pt-6 border-t border-border/30">
                        <div className="text-lg font-medium text-foreground">
                          {testimonial.name}
                        </div>
                        <div className="text-sm text-muted-foreground/70">
                          {testimonial.title}
                        </div>
                        <div className="text-sm text-muted-foreground/50">
                          {testimonial.location}
                        </div>
                      </div>
                    </motion.div>
                  </motion.div>
                </div>
              ))}
            </div>
          </div>

          {/* Navigation */}
          <div className="flex items-center justify-center gap-8 mt-16">
            <motion.button
              onClick={scrollPrev}
              className="w-12 h-12 rounded-full border border-border/50 flex items-center justify-center text-muted-foreground hover:text-foreground hover:border-foreground/50 transition-colors"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <ChevronLeft className="w-5 h-5" />
            </motion.button>

            {/* Pagination Dots */}
            <div className="flex gap-2">
              {testimonials.map((_, index) => (
                <motion.button
                  key={index}
                  onClick={() => emblaApi?.scrollTo(index)}
                  className={`h-1.5 rounded-full transition-all duration-500 ${
                    activeIndex === index 
                      ? "w-8 bg-foreground" 
                      : "w-1.5 bg-muted-foreground/30 hover:bg-muted-foreground/50"
                  }`}
                  whileHover={{ scale: 1.2 }}
                  aria-label={`Go to testimonial ${index + 1}`}
                />
              ))}
            </div>

            <motion.button
              onClick={scrollNext}
              className="w-12 h-12 rounded-full border border-border/50 flex items-center justify-center text-muted-foreground hover:text-foreground hover:border-foreground/50 transition-colors"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <ChevronRight className="w-5 h-5" />
            </motion.button>
          </div>
        </div>
      </div>
    </section>
  );
}
