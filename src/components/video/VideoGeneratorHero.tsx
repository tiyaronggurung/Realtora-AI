import { motion } from "framer-motion";
import type { Easing } from "framer-motion";
import { Video, Zap, Sparkles, Clock, Music, Image, Palette, Download } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useSubscription } from "@/hooks/use-subscription";

interface VideoGeneratorHeroProps {
  onGetStarted: () => void;
}

const CALM_EASING: Easing = [0.16, 1, 0.3, 1] as unknown as Easing;

export function VideoGeneratorHero({ onGetStarted }: VideoGeneratorHeroProps) {
  const { subscription } = useSubscription();
  const tier = subscription?.tier || 'free';

  const features = [
    { icon: Image, label: "Image-to-Video", desc: "Transform photos into dynamic content" },
    { icon: Palette, label: "Custom Styling", desc: "Professional fonts & colors" },
    { icon: Music, label: "Music Library", desc: "20+ royalty-free tracks" },
    { icon: Download, label: "Easy Export", desc: "Download or save to library" },
  ];

  return (
    <div className="space-y-8">
      {/* Hero Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: CALM_EASING }}
        className="text-center max-w-3xl mx-auto"
      >
        <Badge variant="secondary" className="mb-4">
          <Video className="w-3 h-3 mr-1" />
          AI Video Generator
        </Badge>
        <h1 className="text-4xl md:text-5xl font-serif font-medium text-foreground tracking-tight mb-4">
          Transform your listing images into engaging videos in minutes
        </h1>
        <p className="text-lg text-muted-foreground leading-relaxed">
          Create professional property videos quickly and easily from your listing photos. 
          Perfect for social media, listing presentations, and marketing materials — 
          no video editing experience required.
        </p>
      </motion.div>

      {/* Two Modes Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.2, ease: CALM_EASING }}
        className="grid md:grid-cols-2 gap-6 max-w-4xl mx-auto"
      >
        {/* AI Lite Mode */}
        <Card className="relative overflow-hidden border-2 border-amber-500/20 bg-gradient-to-br from-amber-50/50 to-background dark:from-amber-950/20">
          <div className="absolute top-0 right-0 px-3 py-1 bg-amber-500/10 text-amber-600 text-xs font-medium rounded-bl-lg">
            Unlimited Use
          </div>
          <CardContent className="p-6 pt-8">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 rounded-xl bg-amber-500/10 flex items-center justify-center">
                <Zap className="w-6 h-6 text-amber-500" />
              </div>
              <div>
                <h3 className="text-xl font-semibold">AI Lite Mode</h3>
                <p className="text-sm text-muted-foreground">Classic Ken Burns Effects</p>
              </div>
            </div>
            <p className="text-sm text-muted-foreground mb-4">
              Create as many videos as you want with classic zoom effects (zoom in, zoom out, or static). 
              No credits required — only restricted by video length limits.
            </p>
            <div className="space-y-2 text-sm">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-muted-foreground" />
                <span className={tier === 'free' ? 'font-medium' : 'text-muted-foreground'}>
                  Free: Up to 30 seconds
                </span>
                {tier === 'free' && <Badge variant="outline" className="text-xs">Your Plan</Badge>}
              </div>
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-muted-foreground" />
                <span className={tier === 'pro' ? 'font-medium' : 'text-muted-foreground'}>
                  Pro: Up to 60 seconds
                </span>
                {tier === 'pro' && <Badge variant="outline" className="text-xs">Your Plan</Badge>}
              </div>
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-muted-foreground" />
                <span className={tier === 'agency' ? 'font-medium' : 'text-muted-foreground'}>
                  Agency: Up to 5 minutes
                </span>
                {tier === 'agency' && <Badge variant="outline" className="text-xs">Your Plan</Badge>}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Full AI Mode */}
        <Card className="relative overflow-hidden border-2 border-primary/20 bg-gradient-to-br from-primary/5 to-background">
          <div className="absolute top-0 right-0 px-3 py-1 bg-primary/10 text-primary text-xs font-medium rounded-bl-lg">
            Credit Based
          </div>
          <CardContent className="p-6 pt-8">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                <Sparkles className="w-6 h-6 text-primary" />
              </div>
              <div>
                <h3 className="text-xl font-semibold">Full AI Mode</h3>
                <p className="text-sm text-muted-foreground">Advanced Motion Effects</p>
              </div>
            </div>
            <p className="text-sm text-muted-foreground mb-4">
              Advanced perspective zoom and cinematic motion effects for more engaging videos. 
              Uses your AI animation credits for enhanced visual appeal.
            </p>
            <div className="space-y-2 text-sm">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-muted-foreground" />
                <span>Pro: 5 videos/week</span>
              </div>
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-muted-foreground" />
                <span>Agency: 10 videos/week</span>
              </div>
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-muted-foreground" />
                <span className="text-muted-foreground">Powered by Luma AI</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Features Grid */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.4, ease: CALM_EASING }}
        className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-4xl mx-auto"
      >
        {features.map((feature, idx) => (
          <motion.div
            key={feature.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.5 + idx * 0.1, ease: CALM_EASING }}
            className="text-center p-4"
          >
            <div className="w-12 h-12 mx-auto mb-3 rounded-xl bg-muted flex items-center justify-center">
              <feature.icon className="w-6 h-6 text-foreground" />
            </div>
            <h4 className="font-medium text-sm mb-1">{feature.label}</h4>
            <p className="text-xs text-muted-foreground">{feature.desc}</p>
          </motion.div>
        ))}
      </motion.div>

      {/* CTA */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.6, ease: CALM_EASING }}
        className="text-center"
      >
        <Button 
          size="lg" 
          onClick={onGetStarted}
          className="h-14 px-8 text-lg gap-2"
        >
          <Video className="w-5 h-5" />
          Start Creating
        </Button>
        <p className="text-sm text-muted-foreground mt-3">
          Select your photos, customize styling, and generate in 1-2 minutes
        </p>
      </motion.div>
    </div>
  );
}
