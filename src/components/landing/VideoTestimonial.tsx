import { useState } from 'react';
import { motion } from 'framer-motion';
import { Play, Star, TrendingUp, Quote } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

export function VideoTestimonial() {
  const [isPlaying, setIsPlaying] = useState(false);

  return (
    <section className="py-20 md:py-28 bg-gradient-to-b from-background via-primary/5 to-background overflow-hidden">
      <div className="container mx-auto px-4">
        {/* Section Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-12"
        >
          <Badge variant="secondary" className="mb-4 text-xs tracking-wider">
            Featured Story
          </Badge>
          <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold mb-4">
            See How Sarah Grew Her{" "}
            <span className="text-gradient-accent">Business 3x</span>
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            From struggling with content to closing deals from Instagram leads
          </p>
        </motion.div>

        <div className="grid lg:grid-cols-2 gap-8 lg:gap-12 items-center max-w-6xl mx-auto">
          {/* Video Player */}
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="relative group"
          >
            <div className="relative rounded-2xl overflow-hidden shadow-2xl bg-card border border-border/50">
              {/* Video Thumbnail / Embed */}
              {isPlaying ? (
                <div className="aspect-video">
                  <iframe
                    src="https://www.youtube.com/embed/dQw4w9WgXcQ?autoplay=1"
                    title="Agent Success Story"
                    className="w-full h-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>
              ) : (
                <div className="aspect-video relative cursor-pointer" onClick={() => setIsPlaying(true)}>
                  {/* Thumbnail with agent */}
                  <img
                    src="https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=800&h=450&fit=crop"
                    alt="Sarah Mitchell - Real Estate Agent"
                    className="w-full h-full object-cover"
                  />
                  
                  {/* Overlay */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />
                  
                  {/* Play Button */}
                  <motion.div
                    className="absolute inset-0 flex items-center justify-center"
                    whileHover={{ scale: 1.05 }}
                  >
                    <motion.button
                      className="w-20 h-20 rounded-full bg-white/90 backdrop-blur-sm flex items-center justify-center shadow-2xl group-hover:bg-white transition-colors"
                      whileHover={{ scale: 1.1 }}
                      whileTap={{ scale: 0.95 }}
                    >
                      <Play className="w-8 h-8 text-primary fill-primary ml-1" />
                    </motion.button>
                  </motion.div>
                  
                  {/* Duration badge */}
                  <div className="absolute bottom-4 right-4 bg-black/70 text-white text-sm px-2 py-1 rounded">
                    2:34
                  </div>
                </div>
              )}
            </div>
            
            {/* Decorative elements */}
            <div className="absolute -bottom-4 -right-4 w-32 h-32 bg-primary/20 rounded-full blur-3xl -z-10" />
            <div className="absolute -top-4 -left-4 w-24 h-24 bg-accent/20 rounded-full blur-2xl -z-10" />
          </motion.div>

          {/* Testimonial Content */}
          <motion.div
            initial={{ opacity: 0, x: 30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="space-y-6"
          >
            {/* Quote */}
            <div className="relative">
              <Quote className="absolute -top-2 -left-2 w-10 h-10 text-primary/20" />
              <blockquote className="text-xl md:text-2xl font-medium text-foreground leading-relaxed pl-8">
                "I went from spending 10 hours a week on social media to just 15 minutes. 
                The AI creates content that actually sounds like me. I've closed 4 deals 
                directly from Instagram leads this quarter alone."
              </blockquote>
            </div>

            {/* Results Cards */}
            <div className="grid grid-cols-3 gap-4">
              {[
                { value: '300%', label: 'More Engagement' },
                { value: '4', label: 'Deals Closed' },
                { value: '10hrs', label: 'Saved Weekly' },
              ].map((stat, i) => (
                <motion.div
                  key={stat.label}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: 0.3 + i * 0.1 }}
                  className="bg-card border border-border/50 rounded-xl p-4 text-center"
                >
                  <div className="text-2xl md:text-3xl font-bold text-primary">{stat.value}</div>
                  <div className="text-xs text-muted-foreground">{stat.label}</div>
                </motion.div>
              ))}
            </div>

            {/* Agent Info */}
            <div className="flex items-center gap-4 pt-4 border-t border-border/50">
              <img
                src="https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&h=150&fit=crop&crop=face"
                alt="Sarah Mitchell"
                className="w-16 h-16 rounded-full object-cover ring-4 ring-primary/20"
              />
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-bold text-lg text-foreground">Sarah Mitchell</h3>
                  <Badge className="bg-success/20 text-success border-success/30 text-xs">
                    Verified Agent
                  </Badge>
                </div>
                <p className="text-muted-foreground">Luxury Real Estate • Beverly Hills, CA</p>
                <div className="flex gap-0.5 mt-1">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="w-4 h-4 fill-warning text-warning" />
                  ))}
                </div>
              </div>
            </div>

            {/* Social Proof */}
            <motion.div
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              viewport={{ once: true }}
              transition={{ delay: 0.5 }}
              className="flex items-center gap-2 text-sm text-muted-foreground"
            >
              <TrendingUp className="w-4 h-4 text-success" />
              <span>Using RealTora AI for 8 months</span>
            </motion.div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
