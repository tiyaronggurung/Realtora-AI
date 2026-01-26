import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Home, Check, Sparkles, Calendar, Instagram, Zap, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { OnboardingWizard } from "@/components/onboarding/OnboardingWizard";
import { GuidedFirstPost } from "@/components/onboarding/GuidedFirstPost";
import { FirstPostCelebration } from "@/components/onboarding/FirstPostCelebration";
import { triggerHaptic } from "@/hooks/use-haptic";
import realtoraLogo from "@/assets/realtora-logo.png";

const steps = [
  { icon: Sparkles, label: "Learning your brand style", duration: 2000 },
  { icon: Instagram, label: "Connecting to your market", duration: 2500 },
  { icon: Calendar, label: "Planning your first week", duration: 2000 },
];

// Confetti particle component
function Confetti() {
  const colors = ["#3b82f6", "#f97316", "#8b5cf6", "#22c55e", "#eab308"];
  const particles = Array.from({ length: 50 }, (_, i) => ({
    id: i,
    x: Math.random() * 100,
    delay: Math.random() * 0.5,
    duration: 2 + Math.random() * 2,
    color: colors[Math.floor(Math.random() * colors.length)],
    size: 4 + Math.random() * 8,
  }));

  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-50">
      {particles.map((p) => (
        <motion.div
          key={p.id}
          initial={{ y: -20, x: `${p.x}vw`, opacity: 1, rotate: 0 }}
          animate={{
            y: "100vh",
            opacity: [1, 1, 0],
            rotate: 360 * (Math.random() > 0.5 ? 1 : -1),
          }}
          transition={{ duration: p.duration, delay: p.delay, ease: "linear" }}
          style={{
            position: "absolute",
            width: p.size,
            height: p.size,
            backgroundColor: p.color,
            borderRadius: Math.random() > 0.5 ? "50%" : "2px",
          }}
        />
      ))}
    </div>
  );
}

export default function Welcome() {
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(0);
  const [completedSteps, setCompletedSteps] = useState<number[]>([]);
  const [allDone, setAllDone] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(true);
  const [showConfetti, setShowConfetti] = useState(false);
  const [progress, setProgress] = useState(0);
  
  // New states for guided first post flow
  const [showGuidedFirstPost, setShowGuidedFirstPost] = useState(false);
  const [showCelebration, setShowCelebration] = useState(false);
  const [scheduledDate, setScheduledDate] = useState<Date | undefined>();

  useEffect(() => {
    let timeout: NodeJS.Timeout;
    let progressInterval: NodeJS.Timeout;

    if (currentStep < steps.length) {
      const stepDuration = steps[currentStep].duration;
      let elapsed = 0;
      
      // Smooth progress animation
      progressInterval = setInterval(() => {
        elapsed += 50;
        const stepProgress = (currentStep / steps.length) + (elapsed / stepDuration / steps.length);
        setProgress(Math.min(stepProgress * 100, ((currentStep + 1) / steps.length) * 100));
      }, 50);

      timeout = setTimeout(() => {
        triggerHaptic("light");
        setCompletedSteps((prev) => [...prev, currentStep]);
        setCurrentStep((prev) => prev + 1);
      }, stepDuration);
    } else {
      timeout = setTimeout(() => {
        triggerHaptic("medium");
        setShowConfetti(true);
        setAllDone(true);
        setProgress(100);
      }, 500);
    }

    return () => {
      clearTimeout(timeout);
      clearInterval(progressInterval);
    };
  }, [currentStep]);

  // Handle onboarding completion - trigger guided first post
  const handleOnboardingComplete = () => {
    setShowOnboarding(false);
  };

  // Handle guided first post completion
  const handleFirstPostComplete = (date?: Date) => {
    setShowGuidedFirstPost(false);
    setScheduledDate(date);
    setShowCelebration(true);
  };

  // Handle celebration close
  const handleCelebrationClose = () => {
    setShowCelebration(false);
    navigate("/dashboard");
  };

  // Show onboarding wizard first
  if (showOnboarding) {
    return <OnboardingWizard onComplete={handleOnboardingComplete} />;
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-6 relative overflow-hidden">
      {/* Background effects */}
      <div className="absolute inset-0 bg-mesh opacity-30" />
      <motion.div
        className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/20 rounded-full blur-3xl"
        animate={{ scale: [1, 1.2, 1], opacity: [0.2, 0.3, 0.2] }}
        transition={{ duration: 8, repeat: Infinity }}
      />
      <motion.div
        className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-accent/20 rounded-full blur-3xl"
        animate={{ scale: [1.2, 1, 1.2], opacity: [0.3, 0.2, 0.3] }}
        transition={{ duration: 8, repeat: Infinity }}
      />

      {showConfetti && <Confetti />}

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md text-center relative z-10"
      >
        {/* Logo */}
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="flex items-center justify-center gap-3 mb-10"
        >
          <div className="relative">
            <img src={realtoraLogo} alt="RealTora AI" className="w-14 h-14 rounded-2xl shadow-xl" />
            <motion.div
              className="absolute -inset-1 bg-gradient-primary rounded-2xl opacity-50 blur-lg -z-10"
              animate={{ opacity: [0.3, 0.6, 0.3] }}
              transition={{ duration: 2, repeat: Infinity }}
            />
          </div>
        </motion.div>

        {!allDone ? (
          <>
            {/* Main Message */}
            <motion.h1
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-3xl font-bold text-foreground mb-2"
            >
              Setting up your AI
            </motion.h1>
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.1 }}
              className="text-muted-foreground mb-8"
            >
              Your first post will be ready tomorrow morning
            </motion.p>

            {/* Global Progress Bar */}
            <div className="mb-8">
              <div className="h-1.5 w-full bg-secondary rounded-full overflow-hidden">
                <motion.div
                  className="h-full bg-gradient-to-r from-primary to-accent rounded-full"
                  initial={{ width: 0 }}
                  animate={{ width: `${progress}%` }}
                  transition={{ duration: 0.3 }}
                />
              </div>
              <p className="text-xs text-muted-foreground mt-2">{Math.round(progress)}% complete</p>
            </div>

            {/* Progress Steps */}
            <div className="space-y-3">
              {steps.map((step, index) => {
                const isCompleted = completedSteps.includes(index);
                const isActive = currentStep === index;

                return (
                  <motion.div
                    key={step.label}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.1 }}
                    className={`flex items-center gap-4 p-4 rounded-2xl transition-all duration-300 ${
                      isActive
                        ? "bg-gradient-to-r from-accent/10 to-primary/10 border border-accent/30 shadow-lg"
                        : isCompleted
                        ? "bg-secondary/60"
                        : "bg-secondary/30"
                    }`}
                  >
                    <motion.div
                      animate={isActive ? { scale: [1, 1.1, 1] } : {}}
                      transition={{ duration: 1, repeat: isActive ? Infinity : 0 }}
                      className={`w-12 h-12 rounded-xl flex items-center justify-center transition-all duration-300 ${
                        isCompleted
                          ? "bg-accent text-accent-foreground shadow-glow-accent"
                          : isActive
                          ? "bg-accent/20 text-accent"
                          : "bg-secondary text-muted-foreground"
                      }`}
                    >
                      {isCompleted ? (
                        <motion.div
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          transition={{ type: "spring", damping: 10 }}
                        >
                          <Check className="w-6 h-6" />
                        </motion.div>
                      ) : (
                        <step.icon className="w-6 h-6" />
                      )}
                    </motion.div>
                    <span
                      className={`text-left font-medium flex-1 ${
                        isActive || isCompleted
                          ? "text-foreground"
                          : "text-muted-foreground"
                      }`}
                    >
                      {step.label}
                    </span>
                    {isActive && (
                      <div className="flex items-center gap-2">
                        <motion.div
                          animate={{ opacity: [0.5, 1, 0.5] }}
                          transition={{ duration: 1.5, repeat: Infinity }}
                          className="text-xs text-accent font-medium"
                        >
                          Working...
                        </motion.div>
                        <div className="w-5 h-5 border-2 border-accent border-t-transparent rounded-full animate-spin" />
                      </div>
                    )}
                    {isCompleted && (
                      <motion.span
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="text-sm text-accent font-medium"
                      >
                        Done
                      </motion.span>
                    )}
                  </motion.div>
                );
              })}
            </div>
          </>
        ) : (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="space-y-6"
          >
            {/* Success Icon */}
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", damping: 10, delay: 0.2 }}
              className="relative w-24 h-24 mx-auto"
            >
              <div className="absolute inset-0 bg-accent/20 rounded-full animate-ping" />
              <div className="relative w-full h-full rounded-full bg-gradient-to-br from-accent to-primary flex items-center justify-center shadow-xl">
                <Check className="w-12 h-12 text-white" />
              </div>
            </motion.div>

            <div>
              <motion.h1
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="text-3xl font-bold text-foreground mb-2"
              >
                You're all set!
              </motion.h1>
              <motion.p
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
                className="text-muted-foreground"
              >
                Let's create your first post together
              </motion.p>
            </div>

            {/* CTA to create first post */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
              className="space-y-4"
            >
              <Button
                onClick={() => {
                  triggerHaptic("medium");
                  setShowGuidedFirstPost(true);
                }}
                className="w-full h-14 text-base font-semibold rounded-xl bg-gradient-primary hover:opacity-90 shadow-glow group"
                size="lg"
              >
                <Sparkles className="w-5 h-5 mr-2" />
                Create your first post
                <ArrowRight className="w-5 h-5 ml-2 group-hover:translate-x-1 transition-transform" />
              </Button>
              
              <Button
                variant="ghost"
                onClick={() => {
                  triggerHaptic("light");
                  navigate("/dashboard");
                }}
                className="w-full text-muted-foreground"
              >
                Skip for now
              </Button>
            </motion.div>

            {/* Quick benefits */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.7 }}
              className="text-xs text-muted-foreground space-y-1"
            >
              <p>✨ Takes less than 30 seconds</p>
              <p>🎯 AI picks the best topic for you</p>
            </motion.div>
          </motion.div>
        )}
      </motion.div>

      {/* Guided First Post Flow */}
      <GuidedFirstPost
        isOpen={showGuidedFirstPost}
        onClose={() => setShowGuidedFirstPost(false)}
        onComplete={handleFirstPostComplete}
      />

      {/* First Post Celebration */}
      <FirstPostCelebration
        isOpen={showCelebration}
        onClose={handleCelebrationClose}
        scheduledDate={scheduledDate}
      />
    </div>
  );
}
