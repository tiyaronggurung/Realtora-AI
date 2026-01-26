import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { ArrowLeft, Sparkles, Zap, Bug, Shield, Rocket, Calendar } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const Updates = () => {
  const updates = [
    {
      version: "1.5.0",
      date: "January 2025",
      type: "feature",
      title: "Post Success Celebrations",
      description: "Added a beautiful celebration animation with confetti and sound when you successfully post content to social media.",
      highlights: [
        "Full-screen confetti animation",
        "Success sound effect",
        "Platform-specific celebration messages"
      ]
    },
    {
      version: "1.4.0",
      date: "January 2025",
      type: "feature",
      title: "Facebook & Instagram Posting",
      description: "Direct posting to Facebook Pages and Instagram Business accounts is now live! Connect your accounts and post with one click.",
      highlights: [
        "OAuth integration with Facebook",
        "Instagram Business account support",
        "Multi-platform simultaneous posting"
      ]
    },
    {
      version: "1.3.0",
      date: "January 2025",
      type: "feature",
      title: "AI Content Generation",
      description: "Our AI now creates even better real estate content with improved understanding of property descriptions and market trends.",
      highlights: [
        "Smarter caption generation",
        "Hashtag optimization for real estate",
        "Hook-first content structure"
      ]
    },
    {
      version: "1.2.0",
      date: "December 2024",
      type: "feature",
      title: "Content Calendar",
      description: "Plan your content weeks in advance with our new visual calendar. Drag and drop to reschedule posts effortlessly.",
      highlights: [
        "Visual calendar view",
        "Drag-and-drop scheduling",
        "Monthly and weekly views"
      ]
    },
    {
      version: "1.1.0",
      date: "December 2024",
      type: "improvement",
      title: "Performance Improvements",
      description: "Faster load times and smoother animations across the entire platform.",
      highlights: [
        "50% faster page loads",
        "Optimized image compression",
        "Smoother transitions"
      ]
    },
    {
      version: "1.0.0",
      date: "November 2024",
      type: "launch",
      title: "Realtora AI Launch",
      description: "We're excited to announce the official launch of Realtora AI—your AI-powered social media assistant for real estate.",
      highlights: [
        "AI content generation",
        "Multi-platform support",
        "7-day free trial"
      ]
    }
  ];

  const getTypeBadge = (type: string) => {
    switch (type) {
      case "feature":
        return <Badge className="bg-primary/10 text-primary border-primary/20"><Sparkles className="w-3 h-3 mr-1" /> New Feature</Badge>;
      case "improvement":
        return <Badge className="bg-secondary text-secondary-foreground border-secondary/50"><Zap className="w-3 h-3 mr-1" /> Improvement</Badge>;
      case "fix":
        return <Badge className="bg-accent text-accent-foreground border-accent/50"><Bug className="w-3 h-3 mr-1" /> Bug Fix</Badge>;
      case "security":
        return <Badge className="bg-destructive/10 text-destructive border-destructive/20"><Shield className="w-3 h-3 mr-1" /> Security</Badge>;
      case "launch":
        return <Badge className="bg-primary/10 text-primary border-primary/20"><Rocket className="w-3 h-3 mr-1" /> Launch</Badge>;
      default:
        return <Badge variant="secondary">{type}</Badge>;
    }
  };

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
              <Sparkles className="w-12 h-12 text-primary" />
            </div>
          </motion.div>
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-4xl md:text-5xl font-bold text-foreground mb-4"
          >
            What's New
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-lg text-muted-foreground max-w-2xl mx-auto"
          >
            Stay up to date with the latest features, improvements, and fixes in Realtora AI.
          </motion.p>
        </div>
      </section>

      {/* Updates Timeline */}
      <section className="py-16">
        <div className="container mx-auto px-4 max-w-3xl">
          <div className="space-y-8">
            {updates.map((update, index) => (
              <motion.div
                key={update.version}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 * index }}
                className="relative pl-8 border-l-2 border-border pb-8 last:pb-0"
              >
                {/* Timeline dot */}
                <div className="absolute -left-[9px] top-0 w-4 h-4 rounded-full bg-primary border-4 border-background" />
                
                {/* Date and version */}
                <div className="flex items-center gap-3 mb-3">
                  <span className="flex items-center gap-1 text-sm text-muted-foreground">
                    <Calendar className="w-3 h-3" />
                    {update.date}
                  </span>
                  <Badge variant="outline" className="text-xs">v{update.version}</Badge>
                  {getTypeBadge(update.type)}
                </div>

                {/* Content */}
                <div className="p-6 rounded-2xl bg-card border border-border">
                  <h3 className="text-xl font-semibold text-foreground mb-2">{update.title}</h3>
                  <p className="text-muted-foreground text-sm mb-4">{update.description}</p>
                  {update.highlights && (
                    <ul className="space-y-1">
                      {update.highlights.map((highlight, i) => (
                        <li key={i} className="flex items-center gap-2 text-sm text-muted-foreground">
                          <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                          {highlight}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Subscribe CTA */}
      <section className="py-16 bg-muted/30">
        <div className="container mx-auto px-4 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="max-w-xl mx-auto"
          >
            <h2 className="text-2xl font-bold text-foreground mb-4">Never miss an update</h2>
            <p className="text-muted-foreground mb-6">
              Sign up and we'll keep you informed about new features and improvements.
            </p>
            <Link to="/signup">
              <Button size="lg" className="gap-2">
                Get Started Free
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

export default Updates;
