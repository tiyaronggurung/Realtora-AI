import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { 
  Video, 
  Instagram,
  Facebook,
  Sparkles,
  Clock,
  Palette,
  Zap,
  TrendingUp,
  ArrowLeft,
  Calendar,
  BarChart3,
  Wand2,
  Image,
  MessageSquare,
  Target,
  Brain,
  Rocket,
  Quote,
  Star,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import realtoraLogo from "@/assets/realtora-logo.png";

const platforms = [
  { icon: Instagram, name: "Instagram", color: "from-pink-500 to-purple-500", desc: "Posts, Reels & Stories" },
  { icon: Facebook, name: "Facebook", color: "from-blue-500 to-blue-600", desc: "Pages & Groups" },
  { icon: Video, name: "TikTok", color: "from-foreground to-foreground", desc: "Short-form Videos" },
];

const coreFeatures = [
  { 
    icon: Wand2, 
    title: "AI Content Generation", 
    desc: "Generate scroll-stopping captions, hooks, and scripts tailored to real estate in seconds.",
    highlight: true
  },
  { 
    icon: Calendar, 
    title: "Smart Scheduling", 
    desc: "Post at optimal times when your audience is most active. Set it and forget it."
  },
  { 
    icon: Image, 
    title: "Visual Editor", 
    desc: "Edit images, remove backgrounds, and create stunning graphics without leaving the app."
  },
  { 
    icon: Video, 
    title: "Video Generation", 
    desc: "Turn your listings into professional video slideshows with AI-generated scripts."
  },
  { 
    icon: BarChart3, 
    title: "Analytics Dashboard", 
    desc: "Track engagement, growth, and performance across all your connected platforms."
  },
  { 
    icon: Target, 
    title: "Impact Scoring", 
    desc: "AI predicts which content will perform best before you post it."
  },
  { 
    icon: Brain, 
    title: "Content Brain", 
    desc: "The AI learns your style, brand voice, and audience preferences over time."
  },
  { 
    icon: MessageSquare, 
    title: "Topic Suggestions", 
    desc: "Never run out of ideas with AI-generated trending topics for your market."
  },
];

const quickFeatures = [
  { icon: Zap, title: "Daily Posts", desc: "Automatic" },
  { icon: Sparkles, title: "AI Reels", desc: "Professional" },
  { icon: Clock, title: "Best Times", desc: "Optimized" },
  { icon: Palette, title: "Your Brand", desc: "Consistent" },
  { icon: TrendingUp, title: "Growth", desc: "Guaranteed" },
];

const stats = [
  { value: "10+ hrs", label: "Saved per week" },
  { value: "3x", label: "More engagement" },
  { value: "2,500+", label: "Active agents" },
  { value: "50K+", label: "Posts created" },
];

const testimonials = [
  {
    name: "Sarah Mitchell",
    title: "Luxury Real Estate Agent",
    location: "Beverly Hills, CA",
    image: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&h=150&fit=crop&crop=face",
    quote: "I used to spend 10 hours a week on social media. Now I spend 15 minutes. My engagement is up 300%!",
    stats: { metric: "300%", label: "More Engagement" },
  },
  {
    name: "Michael Chen",
    title: "Broker & Team Lead",
    location: "Miami, FL",
    image: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&h=150&fit=crop&crop=face",
    quote: "The AI understands real estate. It creates content that actually resonates with buyers and sellers.",
    stats: { metric: "8 Agents", label: "Using Daily" },
  },
  {
    name: "Jennifer Torres",
    title: "First-Year Agent",
    location: "Austin, TX",
    image: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150&h=150&fit=crop&crop=face",
    quote: "As a new agent, I had no idea how to market myself. Got my first listing from AI-created content!",
    stats: { metric: "1st Listing", label: "From AI Content" },
  },
];

export default function Features() {
  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-border/50 bg-background/80 backdrop-blur-xl">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link to="/" className="flex items-center gap-2">
              <img src={realtoraLogo} alt="RealTora AI" className="w-8 h-8 rounded-lg" />
              <span className="text-lg font-bold text-foreground">
                Real<span className="text-accent">Tora</span> AI
              </span>
            </Link>
          </div>
          <Link to="/#footer">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Home
            </Button>
          </Link>
        </div>
      </header>

      {/* Hero */}
      <section className="py-20 bg-gradient-to-b from-accent/5 to-background relative overflow-hidden">
        <div className="absolute inset-0 bg-mesh opacity-30" />
        <div className="container mx-auto px-4 relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center mb-16"
          >
            <Badge variant="secondary" className="mb-4">All Features</Badge>
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-foreground mb-6">
              Your <span className="text-gradient-accent">AI Marketing Team</span>
            </h1>
            <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto">
              Everything you need to dominate social media as a real estate agent. Works 24/7. Costs less than coffee.
            </p>
          </motion.div>

          {/* Platforms */}
          <div className="flex flex-wrap justify-center gap-6 mb-16">
            {platforms.map((platform, i) => (
              <motion.div
                key={platform.name}
                initial={{ opacity: 0, scale: 0.8, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
                className="flex items-center gap-3 px-6 py-3 rounded-2xl bg-card border border-border/50"
              >
                <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${platform.color} flex items-center justify-center`}>
                  <platform.icon className="w-5 h-5 text-white" />
                </div>
                <div>
                  <p className="font-semibold text-foreground">{platform.name}</p>
                  <p className="text-xs text-muted-foreground">{platform.desc}</p>
                </div>
              </motion.div>
            ))}
          </div>

          {/* Quick Features */}
          <div className="flex flex-wrap justify-center gap-4 max-w-3xl mx-auto">
            {quickFeatures.map((feature, i) => (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 + i * 0.05 }}
                className="glass-card px-6 py-4 rounded-2xl"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-gradient-primary flex items-center justify-center">
                    <feature.icon className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-foreground">{feature.title}</h3>
                    <p className="text-sm text-muted-foreground">{feature.desc}</p>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="py-12 border-y border-border/50 bg-card/50">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {stats.map((stat, i) => (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="text-center"
              >
                <p className="text-3xl md:text-4xl font-bold text-gradient-accent">{stat.value}</p>
                <p className="text-sm text-muted-foreground mt-1">{stat.label}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Core Features Grid */}
      <section className="py-20">
        <div className="container mx-auto px-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
              Powerful Features for Real Estate Pros
            </h2>
            <p className="text-lg text-muted-foreground max-w-xl mx-auto">
              Built specifically for agents who want to grow their brand without spending hours on content.
            </p>
          </motion.div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 max-w-6xl mx-auto">
            {coreFeatures.map((feature, i) => (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.05 }}
              >
                <Card className={`h-full bg-card/60 border-border/50 hover:border-primary/30 transition-all duration-300 hover:-translate-y-1 ${
                  feature.highlight ? "ring-1 ring-primary/20" : ""
                }`}>
                  <CardContent className="p-6">
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-4 ${
                      feature.highlight ? "bg-gradient-primary shadow-glow" : "bg-secondary"
                    }`}>
                      <feature.icon className={`w-6 h-6 ${feature.highlight ? "text-white" : "text-foreground"}`} />
                    </div>
                    <h3 className="font-semibold text-foreground mb-2">{feature.title}</h3>
                    <p className="text-sm text-muted-foreground">{feature.desc}</p>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-20 bg-secondary/30">
        <div className="container mx-auto px-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-12"
          >
            <Badge variant="secondary" className="mb-4">Success Stories</Badge>
            <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
              Real Results from <span className="text-gradient-accent">Real Agents</span>
            </h2>
            <p className="text-lg text-muted-foreground max-w-xl mx-auto">
              See how agents like you are transforming their marketing with AI.
            </p>
          </motion.div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-5xl mx-auto">
            {testimonials.map((testimonial, i) => (
              <motion.div
                key={testimonial.name}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
              >
                <Card className="h-full bg-card/80 border-border/50 hover:border-primary/30 transition-all duration-300 hover:-translate-y-1">
                  <CardContent className="p-6">
                    <Quote className="w-8 h-8 text-primary/30 mb-3" />
                    <p className="text-foreground/90 mb-4 text-sm leading-relaxed">
                      "{testimonial.quote}"
                    </p>
                    <div className="inline-flex items-center gap-2 bg-accent/10 text-accent px-3 py-1.5 rounded-full mb-4 text-xs font-semibold">
                      <TrendingUp className="w-3 h-3" />
                      {testimonial.stats.metric} {testimonial.stats.label}
                    </div>
                    <div className="flex items-center gap-3 pt-4 border-t border-border/50">
                      <img
                        src={testimonial.image}
                        alt={testimonial.name}
                        className="w-10 h-10 rounded-full object-cover ring-2 ring-primary/20"
                      />
                      <div>
                        <div className="font-semibold text-foreground text-sm">{testimonial.name}</div>
                        <div className="text-xs text-muted-foreground">{testimonial.title}</div>
                        <div className="text-xs text-muted-foreground/70">{testimonial.location}</div>
                      </div>
                    </div>
                    <div className="flex gap-0.5 mt-3">
                      {[...Array(5)].map((_, j) => (
                        <Star key={j} className="w-3.5 h-3.5 fill-warning text-warning" />
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 bg-gradient-to-b from-background to-accent/5">
        <div className="container mx-auto px-4 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
              Ready to Transform Your Marketing?
            </h2>
            <p className="text-lg text-muted-foreground mb-8 max-w-lg mx-auto">
              Join 2,500+ agents who are saving 10+ hours per week with AI-powered content.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link to="/signup">
                <Button size="lg" className="bg-gradient-accent text-white shadow-lg">
                  <Rocket className="w-4 h-4 mr-2" />
                  Start Free Trial
                </Button>
              </Link>
              <Link to="/pricing">
                <Button size="lg" variant="outline">
                  View Pricing
                </Button>
              </Link>
            </div>
            <p className="text-sm text-muted-foreground mt-4">
              No credit card required · 7-day free trial
            </p>
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 border-t border-border/50">
        <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
          <p>© {new Date().getFullYear()} RealTora AI. All rights reserved.</p>
          <div className="flex justify-center gap-4 mt-2">
            <Link to="/privacy" className="hover:text-primary transition-colors">Privacy Policy</Link>
            <Link to="/terms" className="hover:text-primary transition-colors">Terms of Service</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}