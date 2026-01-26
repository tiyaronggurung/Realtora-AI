import { useState } from "react";
import { motion } from "framer-motion";
import { Sparkles, ArrowRight, Check, Clock } from "lucide-react";
import { PlanSelectionDialog } from "@/components/billing/PlanSelectionDialog";
import { FREE_TIER_LIMITS, useSubscription } from "@/hooks/use-subscription";
import { cn } from "@/lib/utils";

interface UpgradePromptProps {
  feature?: string;
  title?: string;
  description?: string;
  showUsage?: boolean;
}

export function UpgradePrompt({ 
  feature = "this feature",
  title,
  description,
  showUsage = true,
}: UpgradePromptProps) {
  const [showPlanDialog, setShowPlanDialog] = useState(false);
  const { contentCreatedCount } = useSubscription();
  
  const used = contentCreatedCount;
  const total = FREE_TIER_LIMITS.maxContentCreated;

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        className="w-full"
      >
        <div className="rounded-2xl border border-border/50 bg-card p-8 md:p-10">
          <div className="text-center space-y-6">
            {/* Title & Description - Calm luxury typography */}
            <div className="space-y-3">
              <h3 className="text-2xl md:text-3xl font-normal tracking-tight text-foreground">
                {title || `You've reached your limit`}
              </h3>
              <p className="text-base text-muted-foreground/70 max-w-md mx-auto leading-relaxed">
                {description || `Upgrade to Pro for unlimited AI content, all platforms, and premium features.`}
              </p>
            </div>

            {/* Usage indicator - Minimal style */}
            {showUsage && (
              <div className="py-2">
                <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-muted/50">
                  <span className="text-sm text-muted-foreground">
                    {used} of {total} posts used
                  </span>
                </div>
                <div className="w-full max-w-xs mx-auto h-1 bg-muted/50 rounded-full overflow-hidden mt-3">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.min((used / total) * 100, 100)}%` }}
                    transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
                    className="h-full bg-foreground rounded-full"
                  />
                </div>
              </div>
            )}

            {/* Features preview - Clean list */}
            <div className="grid grid-cols-2 gap-3 py-4 max-w-sm mx-auto">
              {[
                "Unlimited content",
                "All platforms",
                "Video generation",
                "Power-Ups access",
              ].map((feature, i) => (
                <motion.div 
                  key={i} 
                  className="flex items-center gap-2"
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.2 + i * 0.05 }}
                >
                  <Check className="w-4 h-4 text-primary flex-shrink-0" />
                  <span className="text-sm text-muted-foreground">{feature}</span>
                </motion.div>
              ))}
            </div>

            {/* CTA Button - Alven style */}
            <motion.button
              className="inline-flex items-center justify-center gap-2 px-8 py-3 rounded-full text-sm font-medium bg-foreground text-background hover:bg-primary hover:text-primary-foreground transition-all duration-300 group"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => setShowPlanDialog(true)}
            >
              <Sparkles className="w-4 h-4" />
              Start 7-Day Free Trial
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform duration-300" />
            </motion.button>

            {/* Trust signals - Subtle */}
            <p className="text-sm text-muted-foreground/50">
              Card required · $0 today · Cancel anytime
            </p>
          </div>
        </div>
      </motion.div>

      <PlanSelectionDialog 
        open={showPlanDialog} 
        onOpenChange={setShowPlanDialog}
        defaultToPro={true}
      />
    </>
  );
}

// Compact version for inline usage warnings
export function UsageLimitBanner() {
  const [showPlanDialog, setShowPlanDialog] = useState(false);
  const { contentCreatedCount, getRemainingContentCreates, hasFullAccess } = useSubscription();
  
  const remaining = getRemainingContentCreates();
  const total = FREE_TIER_LIMITS.maxContentCreated;

  // Don't show if user has full access (trial or paid)
  if (hasFullAccess()) return null;
  
  // Show warning when 2 or fewer remaining
  if (remaining > 2) return null;

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
        className="rounded-full bg-muted/50 border border-border/50 px-4 py-2.5 flex items-center justify-between gap-4"
      >
        <span className="text-sm text-muted-foreground">
          {remaining === 0 
            ? "No free posts remaining"
            : `${remaining} free post${remaining === 1 ? '' : 's'} left`
          }
        </span>
        <motion.button 
          className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-medium bg-foreground text-background hover:bg-primary hover:text-primary-foreground transition-all duration-300"
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => setShowPlanDialog(true)}
        >
          <Sparkles className="w-3 h-3" />
          Upgrade
        </motion.button>
      </motion.div>

      <PlanSelectionDialog 
        open={showPlanDialog} 
        onOpenChange={setShowPlanDialog}
        defaultToPro={true}
      />
    </>
  );
}