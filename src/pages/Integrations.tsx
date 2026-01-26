import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { ArrowLeft, Facebook, Instagram, Youtube, Music2, CheckCircle, Zap, Shield, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const Integrations = () => {
  const platforms = [
    {
      name: "Facebook",
      icon: Facebook,
      color: "bg-primary",
      status: "live",
      description: "Post to your Facebook Page and reach your local community with AI-generated content.",
      features: ["Page posting", "Photo & video support", "Scheduled publishing", "Analytics tracking"]
    },
    {
      name: "Instagram",
      icon: Instagram,
      color: "bg-gradient-to-br from-accent via-primary to-destructive/80",
      status: "live",
      description: "Share stunning property visuals and Reels to grow your Instagram following.",
      features: ["Feed posts", "Reels support", "Carousel posts", "Hashtag optimization"]
    },
    {
      name: "TikTok",
      icon: Music2,
      color: "bg-foreground",
      status: "live",
      description: "Create viral real estate content and reach younger buyers on TikTok.",
      features: ["Video posting", "Trending sounds", "Caption optimization", "Engagement tracking"]
    },
    {
      name: "YouTube",
      icon: Youtube,
      color: "bg-destructive",
      status: "coming-soon",
      description: "Upload property tours and market updates to build your YouTube presence.",
      features: ["Video uploads", "Shorts support", "SEO optimization", "Thumbnail generation"]
    }
  ];

  const benefits = [
    {
      icon: Zap,
      title: "One-Click Posting",
      description: "Post to all your connected platforms simultaneously with a single click."
    },
    {
      icon: Clock,
      title: "Smart Scheduling",
      description: "AI determines the best times to post for maximum engagement."
    },
    {
      icon: Shield,
      title: "Secure OAuth",
      description: "Industry-standard OAuth 2.0 keeps your social accounts safe."
    }
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border/50 bg-background/80 backdrop-blur-xl sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4 flex items-center gap-4">
          <Link to="/#footer">
            <Button variant="ghost" size="sm" className="gap-2">
              <ArrowLeft className="w-4 h-4" />
              Back to Home
            </Button>
          </Link>
          <div className="flex items-center gap-2">
            <img 
              src="/assets/realtora-logo.png" 
              alt="Realtora AI" 
              className="w-8 h-8 rounded-lg"
            />
            <span className="font-semibold text-foreground">Realtora AI</span>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="py-16 md:py-24 bg-gradient-to-b from-primary/5 to-background">
        <div className="container mx-auto px-4 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex justify-center mb-6"
          >
            <div className="p-4 rounded-2xl bg-primary/10 border border-primary/20">
              <Zap className="w-12 h-12 text-primary" />
            </div>
          </motion.div>
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-4xl md:text-5xl font-bold text-foreground mb-4"
          >
            Platform Integrations
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-lg text-muted-foreground max-w-2xl mx-auto"
          >
            Connect your social media accounts and let Realtora AI post content everywhere—automatically.
          </motion.p>
        </div>
      </section>

      {/* Platforms Grid */}
      <section className="py-16">
        <div className="container mx-auto px-4 max-w-5xl">
          <div className="grid md:grid-cols-2 gap-6">
            {platforms.map((platform, index) => (
              <motion.div
                key={platform.name}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 * index }}
              >
                <Card className="h-full hover:shadow-lg transition-shadow">
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between mb-4">
                      <div className={`p-3 rounded-xl ${platform.color} text-white`}>
                        <platform.icon className="w-6 h-6" />
                      </div>
                      <Badge 
                        variant={platform.status === "live" ? "default" : "secondary"}
                        className={platform.status === "live" ? "bg-primary/10 text-primary border-primary/20" : ""}
                      >
                        {platform.status === "live" ? "Live" : "Coming Soon"}
                      </Badge>
                    </div>
                    <h3 className="text-xl font-semibold text-foreground mb-2">{platform.name}</h3>
                    <p className="text-muted-foreground text-sm mb-4">{platform.description}</p>
                    <ul className="space-y-2">
                      {platform.features.map((feature) => (
                        <li key={feature} className="flex items-center gap-2 text-sm text-muted-foreground">
                          <CheckCircle className="w-4 h-4 text-primary" />
                          {feature}
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits */}
      <section className="py-16 bg-muted/30">
        <div className="container mx-auto px-4 max-w-5xl">
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-2xl md:text-3xl font-bold text-center text-foreground mb-12"
          >
            Why Connect with Realtora AI?
          </motion.h2>
          <div className="grid md:grid-cols-3 gap-8">
            {benefits.map((benefit, index) => (
              <motion.div
                key={benefit.title}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 * index }}
                className="text-center"
              >
                <div className="inline-flex p-3 rounded-xl bg-primary/10 mb-4">
                  <benefit.icon className="w-6 h-6 text-primary" />
                </div>
                <h3 className="font-semibold text-foreground mb-2">{benefit.title}</h3>
                <p className="text-sm text-muted-foreground">{benefit.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-16">
        <div className="container mx-auto px-4 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="max-w-xl mx-auto"
          >
            <h2 className="text-2xl font-bold text-foreground mb-4">Ready to automate your social media?</h2>
            <p className="text-muted-foreground mb-6">
              Start your 7-day free trial and connect your accounts in minutes.
            </p>
            <Link to="/signup">
              <Button size="lg" className="gap-2">
                Start Free Trial
                <ArrowLeft className="w-4 h-4 rotate-180" />
              </Button>
            </Link>
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 border-t border-border/50">
        <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
          <p>© {new Date().getFullYear()} Realtora AI. All rights reserved.</p>
          <div className="flex justify-center gap-4 mt-2">
            <Link to="/privacy" className="hover:text-primary transition-colors">Privacy Policy</Link>
            <Link to="/terms" className="hover:text-primary transition-colors">Terms of Service</Link>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Integrations;
