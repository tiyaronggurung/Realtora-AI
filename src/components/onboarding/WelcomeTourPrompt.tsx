import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, Play, X, Rocket } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useGuidedTour } from "@/hooks/use-guided-tour";

const PROMPT_STORAGE_KEY = "realtora_tour_prompt_dismissed";

export function WelcomeTourPrompt() {
  const { startTour, hasCompletedTour } = useGuidedTour();
  const [isVisible, setIsVisible] = useState(false);
  const [isDismissed, setIsDismissed] = useState(false);

  useEffect(() => {
    // Check if already dismissed or tour completed
    const dismissed = localStorage.getItem(PROMPT_STORAGE_KEY);
    if (dismissed || hasCompletedTour) {
      setIsDismissed(true);
      return;
    }

    // Show prompt after a short delay
    const timer = setTimeout(() => {
      setIsVisible(true);
    }, 2000);

    return () => clearTimeout(timer);
  }, [hasCompletedTour]);

  const handleStartTour = () => {
    setIsVisible(false);
    localStorage.setItem(PROMPT_STORAGE_KEY, "true");
    // Small delay to let the prompt animate out
    setTimeout(() => {
      startTour();
    }, 300);
  };

  const handleDismiss = () => {
    setIsVisible(false);
    setIsDismissed(true);
    localStorage.setItem(PROMPT_STORAGE_KEY, "true");
  };

  if (isDismissed) return null;

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ opacity: 0, y: 50, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 50, scale: 0.9 }}
          transition={{ type: "spring", duration: 0.5 }}
          className="fixed bottom-6 right-6 z-50 max-w-sm"
        >
          <Card className="p-5 border-2 border-primary/20 shadow-2xl bg-card/95 backdrop-blur-sm">
            {/* Close button */}
            <button
              onClick={handleDismiss}
              className="absolute top-3 right-3 text-muted-foreground hover:text-foreground transition-colors"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Content */}
            <div className="flex items-start gap-4">
              <motion.div
                animate={{ rotate: [0, 10, -10, 0] }}
                transition={{ duration: 2, repeat: Infinity, repeatDelay: 3 }}
                className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary to-accent flex items-center justify-center flex-shrink-0"
              >
                <Rocket className="w-6 h-6 text-white" />
              </motion.div>

              <div className="flex-1 min-w-0">
                <h3 className="font-semibold text-foreground mb-1">
                  New here? Take a quick tour! 🎉
                </h3>
                <p className="text-sm text-muted-foreground mb-4">
                  Learn how to create content that gets you more leads in just 30 seconds.
                </p>

                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    onClick={handleStartTour}
                    className="bg-gradient-primary shadow-glow"
                  >
                    <Play className="w-4 h-4 mr-1" />
                    Start Tour
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={handleDismiss}
                    className="text-muted-foreground"
                  >
                    Maybe later
                  </Button>
                </div>
              </div>
            </div>

            {/* Decorative sparkles */}
            <motion.div
              animate={{ opacity: [0.5, 1, 0.5] }}
              transition={{ duration: 2, repeat: Infinity }}
              className="absolute -top-2 -left-2"
            >
              <Sparkles className="w-5 h-5 text-accent" />
            </motion.div>
          </Card>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
