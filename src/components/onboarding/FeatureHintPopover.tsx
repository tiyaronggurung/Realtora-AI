import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Lightbulb } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useFeatureHints, FeatureHint, featureHints } from "@/hooks/use-feature-hints";

interface FeatureHintPopoverProps {
  hintId: FeatureHint;
  children: React.ReactNode;
  position?: "top" | "bottom" | "left" | "right";
  delay?: number; // ms before showing
}

export function FeatureHintPopover({
  hintId,
  children,
  position = "top",
  delay = 500,
}: FeatureHintPopoverProps) {
  const { shouldShowHint, markHintSeen } = useFeatureHints();
  const [isVisible, setIsVisible] = useState(false);
  const hint = featureHints[hintId];

  useEffect(() => {
    if (!shouldShowHint(hintId)) return;

    const timer = setTimeout(() => {
      setIsVisible(true);
    }, delay);

    return () => clearTimeout(timer);
  }, [hintId, delay, shouldShowHint]);

  const handleDismiss = () => {
    setIsVisible(false);
    markHintSeen(hintId);
  };

  const positionClasses = {
    top: "bottom-full left-1/2 -translate-x-1/2 mb-2",
    bottom: "top-full left-1/2 -translate-x-1/2 mt-2",
    left: "right-full top-1/2 -translate-y-1/2 mr-2",
    right: "left-full top-1/2 -translate-y-1/2 ml-2",
  };

  const arrowClasses = {
    top: "top-full left-1/2 -translate-x-1/2 border-t-primary border-x-transparent border-b-transparent",
    bottom: "bottom-full left-1/2 -translate-x-1/2 border-b-primary border-x-transparent border-t-transparent",
    left: "left-full top-1/2 -translate-y-1/2 border-l-primary border-y-transparent border-r-transparent",
    right: "right-full top-1/2 -translate-y-1/2 border-r-primary border-y-transparent border-l-transparent",
  };

  return (
    <div className="relative inline-block">
      {children}
      
      <AnimatePresence>
        {isVisible && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            transition={{ type: "spring", duration: 0.3 }}
            className={`absolute z-50 ${positionClasses[position]}`}
          >
            <div className="bg-primary text-primary-foreground rounded-xl p-4 shadow-xl max-w-[260px] min-w-[200px]">
              {/* Arrow */}
              <div
                className={`absolute w-0 h-0 border-[8px] ${arrowClasses[position]}`}
              />
              
              {/* Header */}
              <div className="flex items-start justify-between gap-2 mb-2">
                <div className="flex items-center gap-2">
                  <span className="text-lg">{hint.emoji}</span>
                  <h4 className="font-semibold text-sm">{hint.title}</h4>
                </div>
                <button
                  onClick={handleDismiss}
                  className="text-primary-foreground/70 hover:text-primary-foreground transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              
              {/* Description */}
              <p className="text-xs text-primary-foreground/90 leading-relaxed mb-3">
                {hint.description}
              </p>
              
              {/* Got it button */}
              <Button
                size="sm"
                variant="secondary"
                onClick={handleDismiss}
                className="w-full h-7 text-xs"
              >
                Got it!
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// Simple inline hint badge for smaller UI elements
export function FeatureHintBadge({ hintId }: { hintId: FeatureHint }) {
  const { shouldShowHint, markHintSeen } = useFeatureHints();
  const hint = featureHints[hintId];

  if (!shouldShowHint(hintId)) return null;

  return (
    <motion.button
      initial={{ scale: 0 }}
      animate={{ scale: 1 }}
      whileHover={{ scale: 1.1 }}
      onClick={() => markHintSeen(hintId)}
      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-accent/20 text-accent text-xs font-medium"
      title={hint.description}
    >
      <Lightbulb className="w-3 h-3" />
      Tip
    </motion.button>
  );
}
