import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Clock, CheckCircle2, X, Sparkles, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useTrialActivation } from "@/hooks/use-trial-activation";
import { TrialChecklistModal } from "./TrialChecklistModal";

export function TrialActivationBanner() {
  const {
    isTrialing,
    daysRemaining,
    completedCount,
    totalCount,
    progressPercent,
    trialBannerDismissed,
    setTrialBannerDismissed,
    logBannerViewed,
  } = useTrialActivation();
  
  const [showChecklist, setShowChecklist] = useState(false);
  const [hasLoggedView, setHasLoggedView] = useState(false);
  
  // Log banner view once per session
  useEffect(() => {
    if (isTrialing && !trialBannerDismissed && !hasLoggedView) {
      logBannerViewed();
      setHasLoggedView(true);
    }
  }, [isTrialing, trialBannerDismissed, hasLoggedView, logBannerViewed]);
  
  if (!isTrialing || trialBannerDismissed) return null;
  
  const isUrgent = daysRemaining <= 2;
  const isComplete = completedCount === totalCount;
  
  return (
    <>
      <AnimatePresence>
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
          className={`
            relative flex items-center justify-between gap-4 px-4 py-3 
            rounded-xl border transition-colors
            ${isUrgent 
              ? "bg-destructive/10 border-destructive/20" 
              : "bg-primary/5 border-primary/20"
            }
          `}
        >
          {/* Left section - Timer */}
          <div className="flex items-center gap-3 min-w-0">
            <div className={`
              flex items-center justify-center w-10 h-10 rounded-full shrink-0
              ${isUrgent ? "bg-destructive/20" : "bg-primary/10"}
            `}>
              <Clock className={`w-5 h-5 ${isUrgent ? "text-destructive" : "text-primary"}`} />
            </div>
            
            <div className="min-w-0">
              <p className="text-sm font-medium text-foreground truncate">
                {daysRemaining === 1 
                  ? "Trial ends tomorrow" 
                  : `Trial ends in ${daysRemaining} days`
                }
              </p>
              <div className="flex items-center gap-2 mt-1">
                <Progress 
                  value={progressPercent} 
                  className="h-1.5 w-20" 
                />
                <span className="text-xs text-muted-foreground">
                  {completedCount}/{totalCount} complete
                </span>
              </div>
            </div>
          </div>
          
          {/* Right section - CTA */}
          <div className="flex items-center gap-2 shrink-0">
            <Button
              size="sm"
              variant={isComplete ? "outline" : "default"}
              className="gap-1.5 text-xs h-8"
              onClick={() => setShowChecklist(true)}
            >
              {isComplete ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  All done!
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5" />
                  Finish setup
                  <ArrowRight className="w-3 h-3" />
                </>
              )}
            </Button>
            
            <button
              onClick={() => setTrialBannerDismissed(true)}
              className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
              aria-label="Dismiss banner"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </motion.div>
      </AnimatePresence>
      
      <TrialChecklistModal
        open={showChecklist}
        onOpenChange={setShowChecklist}
      />
    </>
  );
}
