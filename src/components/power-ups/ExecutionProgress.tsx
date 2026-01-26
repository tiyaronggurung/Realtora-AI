import { motion, AnimatePresence } from "framer-motion";
import { Check, Loader2, Brain, Sparkles, FileText, Zap } from "lucide-react";
import { useEffect, useState } from "react";

interface ExecutionStep {
  id: string;
  label: string;
  icon: React.ElementType;
}

const executionSteps: ExecutionStep[] = [
  { id: "analyzing", label: "Analyzing your input", icon: Brain },
  { id: "researching", label: "Researching market context", icon: Sparkles },
  { id: "generating", label: "Crafting perfect content", icon: FileText },
  { id: "optimizing", label: "Optimizing for engagement", icon: Zap },
];

interface ExecutionProgressProps {
  isExecuting: boolean;
  onComplete?: () => void;
}

export function ExecutionProgress({ isExecuting, onComplete }: ExecutionProgressProps) {
  const [currentStep, setCurrentStep] = useState(0);
  const [completedSteps, setCompletedSteps] = useState<Set<number>>(new Set());

  useEffect(() => {
    if (!isExecuting) {
      setCurrentStep(0);
      setCompletedSteps(new Set());
      return;
    }

    // Progress through steps
    const stepDuration = 1200; // ms per step
    let step = 0;
    
    const interval = setInterval(() => {
      if (step < executionSteps.length - 1) {
        setCompletedSteps((prev) => new Set([...prev, step]));
        step++;
        setCurrentStep(step);
      } else {
        // Stay on last step until completion
        clearInterval(interval);
      }
    }, stepDuration);

    return () => clearInterval(interval);
  }, [isExecuting]);

  if (!isExecuting) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="space-y-6 py-8"
    >
      {/* Animated brain icon */}
      <div className="flex justify-center">
        <motion.div
          animate={{
            scale: [1, 1.1, 1],
            rotate: [0, 5, -5, 0],
          }}
          transition={{
            duration: 2,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          className="relative"
        >
          <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-accent/20 to-primary/20 flex items-center justify-center">
            <Brain className="w-10 h-10 text-accent" />
          </div>
          {/* Orbiting sparkles */}
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
            className="absolute inset-0"
          >
            <Sparkles className="w-4 h-4 text-accent absolute -top-1 left-1/2 -translate-x-1/2" />
            <Sparkles className="w-3 h-3 text-primary absolute top-1/2 -right-1 -translate-y-1/2" />
            <Sparkles className="w-4 h-4 text-accent absolute -bottom-1 left-1/2 -translate-x-1/2" />
            <Sparkles className="w-3 h-3 text-primary absolute top-1/2 -left-1 -translate-y-1/2" />
          </motion.div>
        </motion.div>
      </div>

      {/* Steps */}
      <div className="space-y-3">
        {executionSteps.map((step, idx) => {
          const isCompleted = completedSteps.has(idx);
          const isCurrent = currentStep === idx && !isCompleted;

          return (
            <motion.div
              key={step.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: idx * 0.1 }}
              className={`flex items-center gap-3 p-3 rounded-lg transition-colors ${
                isCurrent
                  ? "bg-accent/10 border border-accent/20"
                  : isCompleted
                  ? "bg-green-500/5"
                  : "opacity-50"
              }`}
            >
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center ${
                  isCompleted
                    ? "bg-green-500/20"
                    : isCurrent
                    ? "bg-accent/20"
                    : "bg-muted"
                }`}
              >
                {isCompleted ? (
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: "spring", stiffness: 500 }}
                  >
                    <Check className="w-4 h-4 text-green-500" />
                  </motion.div>
                ) : isCurrent ? (
                  <Loader2 className="w-4 h-4 text-accent animate-spin" />
                ) : (
                  <step.icon className="w-4 h-4 text-muted-foreground" />
                )}
              </div>
              <span
                className={`text-sm font-medium ${
                  isCompleted
                    ? "text-green-600 dark:text-green-400"
                    : isCurrent
                    ? "text-accent"
                    : "text-muted-foreground"
                }`}
              >
                {step.label}
              </span>
              {isCurrent && (
                <motion.div
                  className="ml-auto flex gap-1"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                >
                  {[0, 1, 2].map((i) => (
                    <motion.div
                      key={i}
                      className="w-1.5 h-1.5 rounded-full bg-accent"
                      animate={{ opacity: [0.3, 1, 0.3] }}
                      transition={{
                        duration: 1,
                        repeat: Infinity,
                        delay: i * 0.2,
                      }}
                    />
                  ))}
                </motion.div>
              )}
            </motion.div>
          );
        })}
      </div>

      <p className="text-center text-sm text-muted-foreground">
        Creating engaging content tailored to your brand...
      </p>
    </motion.div>
  );
}
