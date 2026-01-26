import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, ArrowRight, X, Zap, Crown } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useTrialActivation } from "@/hooks/use-trial-activation";
import { PlanSelectionDialog } from "@/components/billing/PlanSelectionDialog";

export function TrialNudges() {
  const {
    isTrialing,
    shouldShowDay2Nudge,
    shouldShowDay6Nudge,
    completedCount,
    daysRemaining,
  } = useTrialActivation();
  
  const [day2Dismissed, setDay2Dismissed] = useState(false);
  const [day6Dismissed, setDay6Dismissed] = useState(false);
  const [showUpgradeDialog, setShowUpgradeDialog] = useState(false);
  
  // Check localStorage for dismissed states
  useEffect(() => {
    const day2Key = "trial_day2_nudge_dismissed";
    const day6Key = "trial_day6_nudge_dismissed";
    
    setDay2Dismissed(localStorage.getItem(day2Key) === "true");
    setDay6Dismissed(localStorage.getItem(day6Key) === "true");
  }, []);
  
  const dismissDay2 = () => {
    setDay2Dismissed(true);
    localStorage.setItem("trial_day2_nudge_dismissed", "true");
  };
  
  const dismissDay6 = () => {
    setDay6Dismissed(true);
    localStorage.setItem("trial_day6_nudge_dismissed", "true");
  };
  
  if (!isTrialing) return null;
  
  // Day 2 nudge: Help getting started
  const showDay2 = shouldShowDay2Nudge && !day2Dismissed;
  
  // Day 6 nudge: Upgrade prompt with value summary
  const showDay6 = shouldShowDay6Nudge && !day6Dismissed && !showDay2;
  
  return (
    <>
      <AnimatePresence>
        {showDay2 && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.95 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="relative p-4 rounded-xl bg-gradient-to-br from-primary/10 via-primary/5 to-transparent border border-primary/20"
          >
            <button
              onClick={dismissDay2}
              className="absolute top-3 right-3 p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
              aria-label="Dismiss"
            >
              <X className="w-4 h-4" />
            </button>
            
            <div className="flex items-start gap-3">
              <div className="flex items-center justify-center w-10 h-10 rounded-full bg-primary/20 shrink-0">
                <Sparkles className="w-5 h-5 text-primary" />
              </div>
              
              <div className="flex-1 min-w-0 pr-6">
                <p className="text-sm font-medium text-foreground">
                  Need help getting started?
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  Try the Instagram preset with the Modern template for quick, professional results.
                </p>
                
                <Link to="/dashboard/video">
                  <Button size="sm" className="gap-1.5 mt-3 h-8 text-xs">
                    <Zap className="w-3.5 h-3.5" />
                    Create your first video
                    <ArrowRight className="w-3 h-3" />
                  </Button>
                </Link>
              </div>
            </div>
          </motion.div>
        )}
        
        {showDay6 && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.95 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="relative p-4 rounded-xl bg-gradient-to-br from-warning/10 via-destructive/5 to-transparent border border-warning/20"
          >
            <button
              onClick={dismissDay6}
              className="absolute top-3 right-3 p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
              aria-label="Dismiss"
            >
              <X className="w-4 h-4" />
            </button>
            
            <div className="flex items-start gap-3">
              <div className="flex items-center justify-center w-10 h-10 rounded-full bg-warning/20 shrink-0">
                <Crown className="w-5 h-5 text-warning" />
              </div>
              
              <div className="flex-1 min-w-0 pr-6">
                <p className="text-sm font-medium text-foreground">
                  {daysRemaining === 1 
                    ? "Your trial ends tomorrow!" 
                    : `Only ${daysRemaining} days left in your trial`
                  }
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  Keep unlimited video creation, MP4 exports, lead capture pages, and 60+ Power-Ups.
                </p>
                
                <div className="flex items-center gap-2 mt-3">
                  <Button 
                    size="sm" 
                    className="gap-1.5 h-8 text-xs bg-warning hover:bg-warning/90 text-warning-foreground"
                    onClick={() => setShowUpgradeDialog(true)}
                  >
                    <Crown className="w-3.5 h-3.5" />
                    Subscribe now
                  </Button>
                  
                  {completedCount < 2 && (
                    <span className="text-xs text-muted-foreground">
                      You've completed {completedCount}/3 activities
                    </span>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      
      <PlanSelectionDialog
        open={showUpgradeDialog}
        onOpenChange={setShowUpgradeDialog}
      />
    </>
  );
}
