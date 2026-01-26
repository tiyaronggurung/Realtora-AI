import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { 
  Check, 
  Sparkles, 
  Building2, 
  User,
  Loader2,
  ArrowRight,
  Star,
  Clock,
  AlertTriangle,
  X,
  Mail,
  CreditCard
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { useSubscription, SubscriptionTier } from "@/hooks/use-subscription";
import { toast } from "sonner";

interface Plan {
  id: SubscriptionTier;
  name: string;
  price: string;
  priceYearly: string;
  yearlyTotal?: string;
  period: string;
  description: string;
  icon: React.ElementType;
  features: string[];
  popular?: boolean;
  hasTrial?: boolean;
  contactSales?: boolean;
}

const plans: Plan[] = [
  {
    id: "free",
    name: "Basic",
    price: "Free",
    priceYearly: "Free",
    period: "",
    description: "For agents just getting started",
    icon: User,
    features: [
      "5 AI-generated posts/month",
      "1 social platform",
      "Basic templates",
      "Community support",
    ],
  },
  {
    id: "pro",
    name: "Pro Agent",
    price: "$39.99",
    priceYearly: "$29.99",
    yearlyTotal: "$359.88",
    period: "/month",
    description: "For serious agents who want to grow",
    icon: Sparkles,
    features: [
      "Unlimited AI-generated posts",
      "All social platforms",
      "Premium templates",
      "AI video generation",
      "Power-Ups access",
      "Priority support",
      "Analytics dashboard",
    ],
    popular: true,
    hasTrial: true,
  },
  {
    id: "agency",
    name: "Agency",
    price: "$360",
    priceYearly: "$320",
    yearlyTotal: "$3,840",
    period: "/month",
    description: "For teams up to 10 people",
    icon: Building2,
    features: [
      "Everything in Pro",
      "Up to 10 team members",
      "Team collaboration",
      "White-label exports",
      "Custom branding",
      "Dedicated account manager",
      "API access",
    ],
    hasTrial: false,
  },
];

interface PlanSelectionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultToPro?: boolean; // When true, emphasizes Pro tier visually (but still shows all plans)
}

export function PlanSelectionDialog({ 
  open, 
  onOpenChange,
  defaultToPro = false,
}: PlanSelectionDialogProps) {
  const { subscription, startTrial, createCheckoutSession, hasUsedTrial, getTrialDaysRemaining, loading } = useSubscription();
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null);
  const [billingCycle, setBillingCycle] = useState<"monthly" | "yearly">("monthly");
  const [processing, setProcessing] = useState(false);
  const [showDowngradeConfirm, setShowDowngradeConfirm] = useState(false);
  const [pendingDowngradePlan, setPendingDowngradePlan] = useState<SubscriptionTier | null>(null);
  const [trialUsed, setTrialUsed] = useState<boolean | null>(null);

  const currentPlan = subscription?.tier || 'free';
  const trialDaysRemaining = getTrialDaysRemaining();
  const isTrialing = subscription?.status === 'trialing';

  // Check if trial was already used
  useEffect(() => {
    hasUsedTrial().then(setTrialUsed);
  }, [hasUsedTrial]);

  // Get features that will be lost when downgrading
  const getLostFeatures = (fromTier: SubscriptionTier, toTier: SubscriptionTier) => {
    const fromPlan = plans.find(p => p.id === fromTier);
    const toPlan = plans.find(p => p.id === toTier);
    if (!fromPlan || !toPlan) return [];
    
    // Get features in current plan that aren't in the target plan
    return fromPlan.features.filter(f => !toPlan.features.includes(f));
  };

  const handleDowngradeClick = (planId: SubscriptionTier) => {
    setPendingDowngradePlan(planId);
    setShowDowngradeConfirm(true);
  };

  const confirmDowngrade = async () => {
    if (!pendingDowngradePlan) return;
    
    setShowDowngradeConfirm(false);
    await handleSelectPlan(pendingDowngradePlan, false);
    setPendingDowngradePlan(null);
  };

  const handleSelectPlan = async (planId: SubscriptionTier, useTrial: boolean = false) => {
    if (planId === currentPlan) return;
    if (planId === 'free') return; // Can't downgrade to free during trial (handled elsewhere)
    
    setSelectedPlan(planId);
    setProcessing(true);

    // All upgrades go through Stripe checkout now
    // Trial parameter tells Stripe to add 7-day trial period (card required, $0 charge today)
    const result = await createCheckoutSession(
      planId as 'pro' | 'agency', 
      billingCycle === 'yearly' ? 'yearly' : 'monthly',
      useTrial && planId === 'pro' && !trialUsed // Only Pro gets trial option
    );

    setProcessing(false);
    
    if (result.success) {
      onOpenChange(false);
    }
    
    setSelectedPlan(null);
  };

  const getPlanAction = (plan: Plan) => {
    // User is on this plan already
    if (plan.id === currentPlan) {
      if (isTrialing && trialDaysRemaining > 0) {
        return { label: `${trialDaysRemaining} days left`, disabled: true, variant: "secondary" as const, showTrial: false, showSubscribe: false };
      }
      return { label: "Current Plan", disabled: true, variant: "secondary" as const, showTrial: false, showSubscribe: false };
    }
    
    const tierLevels: Record<SubscriptionTier, number> = { free: 0, pro: 1, agency: 2 };
    const currentIndex = tierLevels[currentPlan];
    const planIndex = tierLevels[plan.id];
    
    // Upgrading
    if (planIndex > currentIndex) {
      // For Pro: show trial button if not used, always show subscribe button
      if (plan.id === 'pro') {
        return { 
          label: "Subscribe", 
          disabled: false, 
          variant: "default" as const, 
          showTrial: !trialUsed && !isTrialing, 
          showSubscribe: true 
        };
      }
      // For Agency: only show subscribe (no trial)
      return { label: "Subscribe", disabled: false, variant: "default" as const, showTrial: false, showSubscribe: true };
    }
    
    // Downgrading (not allowed during trial)
    if (isTrialing) {
      return { label: "Finish trial first", disabled: true, variant: "outline" as const, showTrial: false, showSubscribe: false };
    }
    
    return { label: "Downgrade", disabled: false, variant: "outline" as const, showTrial: false, showSubscribe: false };
  };

  if (loading) {
    return null;
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-5xl max-h-[90vh] overflow-y-auto p-8">
        <DialogHeader className="text-center mb-6">
          <DialogTitle className="text-2xl md:text-3xl font-normal tracking-tight">
            Simple, transparent pricing
          </DialogTitle>
          <DialogDescription className="text-muted-foreground/70 text-base">
            Start free. Upgrade when you're ready.
          </DialogDescription>
        </DialogHeader>

        {/* Trial Status Banner */}
        {isTrialing && trialDaysRemaining > 0 && (
          <div className="bg-primary/10 border border-primary/20 rounded-xl p-4 flex items-center gap-3 mb-4">
            <Clock className="w-5 h-5 text-primary" />
            <div>
              <p className="text-sm font-medium text-foreground">
                You're on a {subscription?.tier === 'pro' ? 'Pro' : 'Agency'} trial
              </p>
              <p className="text-xs text-muted-foreground">
                {trialDaysRemaining} days remaining. Add payment method to continue after trial.
              </p>
            </div>
          </div>
        )}

        {/* Billing Toggle - Alven style minimal */}
        <div className="flex justify-center mb-8">
          <div className="inline-flex items-center gap-1 p-1 bg-muted/50 rounded-full">
            <button
              onClick={() => setBillingCycle("monthly")}
              className={cn(
                "px-5 py-2 rounded-full text-sm font-medium transition-all duration-300",
                billingCycle === "monthly"
                  ? "bg-foreground text-background"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              Monthly
            </button>
            <button
              onClick={() => setBillingCycle("yearly")}
              className={cn(
                "px-5 py-2 rounded-full text-sm font-medium transition-all duration-300 flex items-center gap-2",
                billingCycle === "yearly"
                  ? "bg-foreground text-background"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              Yearly
              <span className={cn(
                "text-xs px-2 py-0.5 rounded-full transition-all duration-300",
                billingCycle === "yearly" ? "bg-success text-white" : "bg-success/20 text-success"
              )}>
                -25%
              </span>
            </button>
          </div>
        </div>

        {/* Plans Grid - Alven style clean boxes */}
        <div className="grid gap-4 md:gap-6 md:grid-cols-3">
          {plans
            .map((plan, index) => {
            const action = getPlanAction(plan);
            const isCurrent = plan.id === currentPlan;
            const isSelected = selectedPlan === plan.id;
            
            // Check if this is a downgrade option
            const tierLevels: Record<SubscriptionTier, number> = { free: 0, pro: 1, agency: 2 };
            const isDowngrade = tierLevels[plan.id] < tierLevels[currentPlan];
            const showDowngradeButton = isDowngrade && plan.id !== currentPlan;
            const canDowngrade = showDowngradeButton && !isTrialing;
            
            // Emphasize Pro tier when defaultToPro is true or plan is popular
            const isPro = plan.id === 'pro';
            const isPopular = plan.popular || (defaultToPro && isPro);

            return (
              <motion.div
                key={plan.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                className="relative"
              >
                <motion.div
                  className={cn(
                    "h-full rounded-2xl p-6 transition-all duration-500",
                    isPopular && !isCurrent
                      ? "bg-foreground text-background"
                      : isCurrent
                        ? "bg-accent/10 border border-accent/30"
                        : "bg-card border border-border/50 hover:border-border"
                  )}
                  whileHover={{ y: -4, transition: { duration: 0.3, ease: [0.16, 1, 0.3, 1] } }}
                >
                  {/* Popular/Current Badge */}
                  {isPopular && !isCurrent && (
                    <div className="absolute -top-3 left-6">
                      <span className="text-[10px] uppercase tracking-[0.15em] bg-primary text-primary-foreground px-3 py-1 rounded-full font-medium">
                        Most popular
                      </span>
                    </div>
                  )}

                  {isCurrent && (
                    <div className="absolute -top-3 left-6">
                      <span className="text-[10px] uppercase tracking-[0.15em] bg-accent text-accent-foreground px-3 py-1 rounded-full font-medium">
                        {isTrialing ? 'Trial Active' : 'Current Plan'}
                      </span>
                    </div>
                  )}

                  {/* Plan name & price */}
                  <div className="mb-6 pt-2">
                    <h3 className={cn(
                      "text-sm font-medium uppercase tracking-[0.1em] mb-4",
                      isPopular && !isCurrent ? "text-background/60" : "text-muted-foreground"
                    )}>
                      {plan.name}
                    </h3>
                    
                    <div className="flex items-baseline gap-1 mb-2">
                      <span className={cn(
                        "text-4xl md:text-5xl font-light tracking-tight",
                        isPopular && !isCurrent ? "text-background" : "text-foreground"
                      )}>
                        {billingCycle === "monthly" ? plan.price : plan.priceYearly}
                      </span>
                      {plan.period && (
                        <span className={cn(
                          "text-sm",
                          isPopular && !isCurrent ? "text-background/50" : "text-muted-foreground/60"
                        )}>
                          /mo
                        </span>
                      )}
                    </div>
                    
                    {billingCycle === "yearly" && plan.yearlyTotal && (
                      <p className={cn(
                        "text-xs",
                        isPopular && !isCurrent ? "text-background/40" : "text-muted-foreground/50"
                      )}>
                        Billed annually
                      </p>
                    )}
                  </div>

                  {/* Features */}
                  <div className="space-y-3 mb-6">
                    {plan.features.map((feature, i) => (
                      <div key={i} className="flex items-start gap-3">
                        <Check className={cn(
                          "w-4 h-4 mt-0.5 flex-shrink-0",
                          isPopular && !isCurrent ? "text-background/60" : "text-primary"
                        )} />
                        <span className={cn(
                          "text-sm",
                          isPopular && !isCurrent ? "text-background/80" : "text-muted-foreground"
                        )}>
                          {feature}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Action Button */}
                  {showDowngradeButton ? (
                    <motion.button
                      className={cn(
                        "w-full py-2.5 rounded-full text-xs font-medium flex items-center justify-center gap-2 transition-all duration-300",
                        "bg-muted text-muted-foreground hover:bg-muted/80"
                      )}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      disabled={!canDowngrade || (isSelected && processing)}
                      onClick={() => canDowngrade && handleDowngradeClick(plan.id)}
                    >
                      {isSelected && processing ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          Processing...
                        </>
                      ) : (
                        "Downgrade"
                      )}
                    </motion.button>
                  ) : plan.id === 'pro' && !isCurrent ? (
                    <div className="space-y-2">
                      {/* Trial Button */}
                      {action.showTrial && (
                        <motion.button
                          className={cn(
                            "w-full py-2.5 rounded-full text-xs font-medium flex items-center justify-center gap-2 transition-all duration-300 group",
                            "bg-background text-foreground hover:bg-primary hover:text-primary-foreground"
                          )}
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          disabled={isSelected && processing}
                          onClick={() => handleSelectPlan(plan.id, true)}
                        >
                          {isSelected && processing ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              Redirecting...
                            </>
                          ) : (
                            <>
                              Start 7-Day Free Trial
                              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform duration-300" />
                            </>
                          )}
                        </motion.button>
                      )}
                      {/* Subscribe Button */}
                      <motion.button
                        className={cn(
                          "w-full py-2.5 rounded-full text-xs font-medium flex items-center justify-center gap-2 transition-all duration-300 group",
                          action.showTrial 
                            ? "border border-background/30 text-background/80 hover:bg-background/10"
                            : "bg-background text-foreground hover:bg-primary hover:text-primary-foreground"
                        )}
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        disabled={isSelected && processing}
                        onClick={() => handleSelectPlan(plan.id, false)}
                      >
                        {isSelected && processing ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            Redirecting...
                          </>
                        ) : (
                          <>
                            {action.showTrial ? "Skip Trial & Subscribe" : "Subscribe Now"}
                            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform duration-300" />
                          </>
                        )}
                      </motion.button>
                      {action.showTrial && (
                        <p className={cn(
                          "text-[10px] text-center",
                          "text-background/40"
                        )}>
                          Card required • $0 today • Auto-bills after 7 days
                        </p>
                      )}
                    </div>
                  ) : plan.id === 'agency' && !isCurrent ? (
                    <motion.button
                      className="w-full py-2.5 rounded-full text-xs font-medium flex items-center justify-center gap-2 transition-all duration-300 group bg-foreground text-background hover:bg-primary hover:text-primary-foreground"
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      disabled={isSelected && processing}
                      onClick={() => handleSelectPlan(plan.id, false)}
                    >
                      {isSelected && processing ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          Redirecting...
                        </>
                      ) : (
                        <>
                          Subscribe to Agency
                          <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform duration-300" />
                        </>
                      )}
                    </motion.button>
                  ) : isCurrent ? (
                    <div className={cn(
                      "w-full py-2.5 rounded-full text-xs font-medium flex items-center justify-center gap-2 bg-accent/20 text-accent"
                    )}>
                      {isTrialing ? `${trialDaysRemaining} days left` : 'Current Plan'}
                    </div>
                  ) : (
                    <motion.button
                      className="w-full py-2.5 rounded-full text-xs font-medium flex items-center justify-center gap-2 transition-all duration-300 group bg-foreground text-background hover:bg-primary hover:text-primary-foreground"
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      disabled={action.disabled || (isSelected && processing)}
                      onClick={() => handleSelectPlan(plan.id, false)}
                    >
                      {isSelected && processing ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          Processing...
                        </>
                      ) : (
                        <>
                          {action.label}
                          {!action.disabled && <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform duration-300" />}
                        </>
                      )}
                    </motion.button>
                  )}
                </motion.div>
              </motion.div>
            );
          })}
        </div>

        {/* Footer Note - Alven style */}
        <p className="text-center text-sm text-muted-foreground/50 pt-4">
          7-day free trial on Pro · No charge today · Cancel anytime
        </p>
      </DialogContent>

      {/* Downgrade Confirmation Dialog */}
      <AlertDialog open={showDowngradeConfirm} onOpenChange={setShowDowngradeConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-full bg-destructive/10 flex items-center justify-center">
                <AlertTriangle className="w-5 h-5 text-destructive" />
              </div>
              <AlertDialogTitle>Confirm Downgrade</AlertDialogTitle>
            </div>
            <AlertDialogDescription asChild>
              <div className="space-y-3">
                <p>
                  Are you sure you want to downgrade to the{" "}
                  <span className="font-medium text-foreground">
                    {plans.find(p => p.id === pendingDowngradePlan)?.name}
                  </span>{" "}
                  plan?
                </p>
                
                {pendingDowngradePlan && (
                  <div className="bg-destructive/5 border border-destructive/20 rounded-lg p-3">
                    <p className="text-sm font-medium text-foreground mb-2">
                      You will lose access to:
                    </p>
                    <ul className="space-y-1.5">
                      {getLostFeatures(currentPlan, pendingDowngradePlan).map((feature, i) => (
                        <li key={i} className="flex items-start gap-2 text-sm">
                          <X className="w-4 h-4 text-destructive shrink-0 mt-0.5" />
                          <span>{feature}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                
                <p className="text-sm text-muted-foreground">
                  This change will take effect at the end of your current billing period.
                </p>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDowngrade}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Confirm Downgrade
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Dialog>
  );
}
