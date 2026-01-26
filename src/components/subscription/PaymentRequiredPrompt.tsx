import { useState } from "react";
import { motion } from "framer-motion";
import { CreditCard, ArrowRight, Check } from "lucide-react";
import { PlanSelectionDialog } from "@/components/billing/PlanSelectionDialog";
import { TIER_PRICING } from "@/hooks/use-subscription";
import { cn } from "@/lib/utils";

interface PaymentRequiredPromptProps {
  title?: string;
  description?: string;
}

export function PaymentRequiredPrompt({ 
  title = "Your trial has ended",
  description = "Subscribe to continue creating unlimited AI content and access all premium features.",
}: PaymentRequiredPromptProps) {
  const [showPlanDialog, setShowPlanDialog] = useState(false);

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
                {title}
              </h3>
              <p className="text-base text-muted-foreground/70 max-w-md mx-auto leading-relaxed">
                {description}
              </p>
            </div>

            {/* Status badge - Minimal */}
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-muted/50">
              <span className="w-2 h-2 rounded-full bg-destructive animate-pulse" />
              <span className="text-sm text-muted-foreground">Trial ended</span>
            </div>

            {/* Pro plan card - Inverted style like landing page */}
            <motion.div 
              className="max-w-xs mx-auto"
              whileHover={{ y: -4, transition: { duration: 0.3, ease: [0.16, 1, 0.3, 1] } }}
            >
              <div className="rounded-2xl bg-foreground text-background p-6">
                <div className="mb-4">
                  <p className="text-xs font-medium uppercase tracking-[0.1em] text-background/60 mb-2">
                    Pro Agent
                  </p>
                  <div className="flex items-baseline gap-1">
                    <span className="text-4xl font-light tracking-tight text-background">
                      ${TIER_PRICING.pro.monthly}
                    </span>
                    <span className="text-sm text-background/50">/mo</span>
                  </div>
                </div>

                {/* Features */}
                <div className="space-y-2 mb-6">
                  {[
                    "Unlimited AI content",
                    "All social platforms",
                    "Video generation",
                    "Priority support",
                  ].map((feature, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-background/60 flex-shrink-0" />
                      <span className="text-sm text-background/80">{feature}</span>
                    </div>
                  ))}
                </div>

                {/* CTA inside card */}
                <motion.button
                  className="w-full py-2.5 rounded-full text-xs font-medium flex items-center justify-center gap-2 bg-background text-foreground hover:bg-primary hover:text-primary-foreground transition-all duration-300 group"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setShowPlanDialog(true)}
                >
                  <CreditCard className="w-3.5 h-3.5" />
                  Subscribe Now
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform duration-300" />
                </motion.button>
              </div>
            </motion.div>

            {/* Trust signals - Subtle */}
            <p className="text-sm text-muted-foreground/50">
              Secure payment · Cancel anytime · Instant access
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