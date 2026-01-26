import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  AlertTriangle,
  X,
  ChevronRight,
  Gift,
  Pause,
  Sparkles,
  Video,
  Calendar,
  Brain,
  TrendingUp,
  Check,
  Loader2,
  Heart
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useSubscription } from "@/hooks/use-subscription";

const cancellationReasons = [
  { id: "too-expensive", label: "It's too expensive" },
  { id: "not-using", label: "I'm not using it enough" },
  { id: "missing-features", label: "Missing features I need" },
  { id: "found-alternative", label: "Found a better alternative" },
  { id: "temporary-break", label: "Taking a temporary break" },
  { id: "business-closed", label: "Closing my business" },
  { id: "other", label: "Other reason" },
];

const featuresLosing = [
  { icon: Sparkles, label: "Unlimited AI-generated posts" },
  { icon: Video, label: "AI video generation" },
  { icon: Brain, label: "Smart content recommendations" },
  { icon: Calendar, label: "Auto-scheduling" },
  { icon: TrendingUp, label: "Analytics & insights" },
];

interface CancellationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CancellationDialog({ open, onOpenChange }: CancellationDialogProps) {
  const { user } = useAuth();
  const { subscription, cancelSubscription, pauseSubscription } = useSubscription();
  const [step, setStep] = useState(1);
  const [selectedReason, setSelectedReason] = useState<string>("");
  const [additionalFeedback, setAdditionalFeedback] = useState("");
  const [processing, setProcessing] = useState(false);
  const [scheduledPostsCount, setScheduledPostsCount] = useState(0);

  // Fetch scheduled posts count
  useEffect(() => {
    async function fetchScheduledPosts() {
      if (!user?.id) return;
      const { count } = await supabase
        .from('scheduled_posts')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', user.id)
        .eq('status', 'pending');
      setScheduledPostsCount(count || 0);
    }
    if (open) {
      fetchScheduledPosts();
    }
  }, [user?.id, open]);

  const sendSubscriptionEmail = async (action: "cancelled" | "paused") => {
    try {
      const { error } = await supabase.functions.invoke("send-subscription-email", {
        body: {
          email: user?.email || "",
          name: user?.user_metadata?.display_name || user?.email?.split("@")[0] || "there",
          action,
          endDate: action === "cancelled" ? "January 17, 2026" : undefined,
          pauseDuration: action === "paused" ? "1 month" : undefined,
        },
      });
      if (error) {
        console.error("Error sending email:", error);
      }
    } catch (err) {
      console.error("Failed to send subscription email:", err);
    }
  };

  const handleClose = () => {
    if (!processing) {
      setStep(1);
      setSelectedReason("");
      setAdditionalFeedback("");
      onOpenChange(false);
    }
  };

  const handleContinueToStep2 = () => {
    if (!selectedReason) {
      toast.error("Please select a reason");
      return;
    }
    setStep(2);
  };

  const handleAcceptOffer = async () => {
    setProcessing(true);
    await new Promise((resolve) => setTimeout(resolve, 1000));
    setProcessing(false);
    toast.success("Amazing! 50% discount applied to your next 3 months!");
    handleClose();
  };

  const handlePauseSubscription = async () => {
    setProcessing(true);
    
    const result = await pauseSubscription(1);
    
    if (result.success) {
      // Send pause email notification
      await sendSubscriptionEmail("paused");
      toast.success("Your subscription is paused for 1 month. We'll be here when you're ready!");
    }
    
    setProcessing(false);
    handleClose();
  };

  const handleConfirmCancel = async () => {
    setProcessing(true);
    
    const result = await cancelSubscription(selectedReason, additionalFeedback);
    
    if (result.success) {
      // Send cancellation email notification
      await sendSubscriptionEmail("cancelled");
      toast.success("Your subscription has been cancelled. You're now on the free plan.");
    }
    
    setProcessing(false);
    handleClose();
  };

  // Calculate end date for display
  const getAccessEndDate = () => {
    if (subscription?.current_period_ends_at) {
      return new Date(subscription.current_period_ends_at).toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric'
      });
    }
    return 'immediately';
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-lg">
        <AnimatePresence mode="wait">
          {/* Step 1: Reason Selection */}
          {step === 1 && (
            <motion.div
              key="step1"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2 text-lg">
                  <Heart className="w-5 h-5 text-pink-500" />
                  We're sad to see you go
                </DialogTitle>
              </DialogHeader>

              <p className="text-sm text-muted-foreground">
                Before you leave, please help us improve by sharing why you're cancelling.
              </p>

              <RadioGroup value={selectedReason} onValueChange={setSelectedReason}>
                <div className="space-y-2">
                  {cancellationReasons.map((reason) => (
                    <div
                      key={reason.id}
                      className={cn(
                        "flex items-center space-x-3 rounded-lg border p-3 cursor-pointer transition-all",
                        selectedReason === reason.id
                          ? "border-primary bg-primary/5"
                          : "border-border hover:border-primary/50"
                      )}
                      onClick={() => setSelectedReason(reason.id)}
                    >
                      <RadioGroupItem value={reason.id} id={reason.id} />
                      <Label htmlFor={reason.id} className="cursor-pointer flex-1">
                        {reason.label}
                      </Label>
                    </div>
                  ))}
                </div>
              </RadioGroup>

              {selectedReason === "other" && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                >
                  <Textarea
                    placeholder="Tell us more about why you're leaving..."
                    value={additionalFeedback}
                    onChange={(e) => setAdditionalFeedback(e.target.value)}
                    className="resize-none"
                    rows={3}
                  />
                </motion.div>
              )}

              <div className="flex gap-3">
                <Button variant="outline" className="flex-1" onClick={handleClose}>
                  Never mind
                </Button>
                <Button className="flex-1" onClick={handleContinueToStep2}>
                  Continue
                  <ChevronRight className="w-4 h-4 ml-1" />
                </Button>
              </div>
            </motion.div>
          )}

          {/* Step 2: Retention Offer */}
          {step === 2 && (
            <motion.div
              key="step2"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="space-y-6"
            >
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2 text-lg">
                  <AlertTriangle className="w-5 h-5 text-amber-500" />
                  Wait! Here's what you'll lose
                </DialogTitle>
              </DialogHeader>

              {/* Features losing */}
              <div className="bg-destructive/5 border border-destructive/20 rounded-xl p-4 space-y-3">
                {featuresLosing.map((feature, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-destructive/10 flex items-center justify-center">
                      <feature.icon className="w-4 h-4 text-destructive" />
                    </div>
                    <span className="text-sm text-foreground line-through opacity-60">
                      {feature.label}
                    </span>
                    <X className="w-4 h-4 text-destructive ml-auto" />
                  </div>
                ))}
              </div>

              {/* Special Offer */}
              <div className="relative">
                <div className="absolute -top-3 left-4">
                  <span className="bg-green-500 text-white text-xs font-bold px-2 py-1 rounded-full">
                    SPECIAL OFFER
                  </span>
                </div>
                <div className="bg-gradient-to-r from-green-500/10 to-emerald-500/10 border border-green-500/30 rounded-xl p-4 pt-5">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-full bg-green-500/20 flex items-center justify-center shrink-0">
                      <Gift className="w-5 h-5 text-green-600" />
                    </div>
                    <div>
                      <h4 className="font-semibold text-foreground">Stay and save 50%</h4>
                      <p className="text-sm text-muted-foreground">
                        Get 50% off for the next 3 months. That's just $19.99/month!
                      </p>
                      <Button 
                        className="mt-3 bg-green-600 hover:bg-green-700"
                        onClick={handleAcceptOffer}
                        disabled={processing}
                      >
                        {processing ? (
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        ) : (
                          <Check className="w-4 h-4 mr-2" />
                        )}
                        Claim 50% Off
                      </Button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Pause Option */}
              <div className="bg-secondary/50 rounded-xl p-4">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-full bg-blue-500/20 flex items-center justify-center shrink-0">
                    <Pause className="w-5 h-5 text-blue-600" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-foreground">Need a break instead?</h4>
                    <p className="text-sm text-muted-foreground">
                      Pause your subscription for 1 month—no charge, no commitment.
                    </p>
                    <Button 
                      variant="outline" 
                      className="mt-3"
                      onClick={handlePauseSubscription}
                      disabled={processing}
                    >
                      <Pause className="w-4 h-4 mr-2" />
                      Pause for 1 Month
                    </Button>
                  </div>
                </div>
              </div>

              {/* Continue to cancel */}
              <div className="pt-2 border-t border-border">
                <button
                  onClick={() => setStep(3)}
                  className="text-sm text-muted-foreground hover:text-foreground underline underline-offset-4 transition-colors"
                  disabled={processing}
                >
                  No thanks, continue to cancel
                </button>
              </div>
            </motion.div>
          )}

          {/* Step 3: Final Confirmation */}
          {step === 3 && (
            <motion.div
              key="step3"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="space-y-6"
            >
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2 text-lg">
                  <AlertTriangle className="w-5 h-5 text-destructive" />
                  Are you absolutely sure?
                </DialogTitle>
              </DialogHeader>

              <div className="bg-destructive/5 border border-destructive/20 rounded-xl p-4 space-y-3">
                <p className="text-sm text-foreground">
                  By cancelling, you'll lose access to:
                </p>
                <ul className="text-sm text-muted-foreground space-y-1">
                  {scheduledPostsCount > 0 && (
                    <li>• All your scheduled posts ({scheduledPostsCount} pending)</li>
                  )}
                  <li>• AI-generated content history</li>
                  <li>• Analytics and performance data</li>
                  <li>• Priority support access</li>
                </ul>
                <p className="text-sm text-muted-foreground pt-2">
                  Your subscription will be cancelled {getAccessEndDate() === 'immediately' ? 'immediately' : <>and access ends <strong className="text-foreground">{getAccessEndDate()}</strong></>}.
                </p>
              </div>

              <div className="flex flex-col gap-3">
                <Button 
                  variant="outline" 
                  className="w-full"
                  onClick={() => setStep(2)}
                  disabled={processing}
                >
                  Go back to offers
                </Button>
                <Button 
                  variant="destructive" 
                  className="w-full"
                  onClick={handleConfirmCancel}
                  disabled={processing}
                >
                  {processing ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Cancelling...
                    </>
                  ) : (
                    "Yes, cancel my subscription"
                  )}
                </Button>
              </div>

              <p className="text-xs text-center text-muted-foreground">
                Changed your mind? You can resubscribe anytime from Settings.
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </DialogContent>
    </Dialog>
  );
}