import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronLeft, ChevronRight, X, Sparkles, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useGuidedTour, TourStep } from "@/hooks/use-guided-tour";
import { createPortal } from "react-dom";

interface SpotlightPosition {
  top: number;
  left: number;
  width: number;
  height: number;
}

function TourSpotlight({ position }: { position: SpotlightPosition | null }) {
  if (!position) return null;

  const padding = 8;

  return (
    <div className="fixed inset-0 z-[9998] pointer-events-none">
      {/* Dark overlay with cutout */}
      <svg className="absolute inset-0 w-full h-full">
        <defs>
          <mask id="spotlight-mask">
            <rect x="0" y="0" width="100%" height="100%" fill="white" />
            <rect
              x={position.left - padding}
              y={position.top - padding}
              width={position.width + padding * 2}
              height={position.height + padding * 2}
              rx="12"
              fill="black"
            />
          </mask>
        </defs>
        <rect
          x="0"
          y="0"
          width="100%"
          height="100%"
          fill="rgba(0, 0, 0, 0.75)"
          mask="url(#spotlight-mask)"
        />
      </svg>

      {/* Glow ring around spotlight */}
      <div
        className="absolute rounded-xl border-2 border-primary shadow-[0_0_30px_rgba(var(--primary),0.5)] animate-pulse"
        style={{
          top: position.top - padding,
          left: position.left - padding,
          width: position.width + padding * 2,
          height: position.height + padding * 2,
        }}
      />
    </div>
  );
}

interface TourTooltipProps {
  step: TourStep;
  position: SpotlightPosition | null;
  currentIndex: number;
  totalSteps: number;
  onNext: () => void;
  onPrev: () => void;
  onSkip: () => void;
}

function TourTooltip({
  step,
  position,
  currentIndex,
  totalSteps,
  onNext,
  onPrev,
  onSkip,
}: TourTooltipProps) {
  const tooltipRef = useRef<HTMLDivElement>(null);
  const [tooltipPosition, setTooltipPosition] = useState({ top: 0, left: 0 });

  useEffect(() => {
    if (!position || !tooltipRef.current) return;

    const tooltip = tooltipRef.current;
    const tooltipRect = tooltip.getBoundingClientRect();
    const padding = 20;

    let top = 0;
    let left = 0;

    switch (step.position || "bottom") {
      case "top":
        top = position.top - tooltipRect.height - padding;
        left = position.left + position.width / 2 - tooltipRect.width / 2;
        break;
      case "bottom":
        top = position.top + position.height + padding;
        left = position.left + position.width / 2 - tooltipRect.width / 2;
        break;
      case "left":
        top = position.top + position.height / 2 - tooltipRect.height / 2;
        left = position.left - tooltipRect.width - padding;
        break;
      case "right":
        top = position.top + position.height / 2 - tooltipRect.height / 2;
        left = position.left + position.width + padding;
        break;
    }

    // Keep tooltip within viewport
    const viewportPadding = 16;
    top = Math.max(viewportPadding, Math.min(top, window.innerHeight - tooltipRect.height - viewportPadding));
    left = Math.max(viewportPadding, Math.min(left, window.innerWidth - tooltipRect.width - viewportPadding));

    setTooltipPosition({ top, left });
  }, [position, step.position]);

  const isLastStep = currentIndex === totalSteps - 1;

  return (
    <motion.div
      ref={tooltipRef}
      initial={{ opacity: 0, scale: 0.9, y: 10 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.9, y: 10 }}
      transition={{ type: "spring", duration: 0.4 }}
      className="fixed z-[9999] w-[320px] bg-card border border-border rounded-2xl shadow-2xl overflow-hidden"
      style={{ top: tooltipPosition.top, left: tooltipPosition.left }}
    >
      {/* Header */}
      <div className="bg-gradient-to-r from-primary/10 to-accent/10 px-5 py-4 border-b border-border/50">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-2xl">{step.emoji}</span>
            <div>
              <h3 className="font-semibold text-foreground">{step.title}</h3>
              <p className="text-xs text-muted-foreground">
                Step {currentIndex + 1} of {totalSteps}
              </p>
            </div>
          </div>
          <button
            onClick={onSkip}
            className="text-muted-foreground hover:text-foreground transition-colors p-1"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="p-5">
        <p className="text-sm text-muted-foreground leading-relaxed mb-4">
          {step.description}
        </p>

        {/* Progress dots */}
        <div className="flex items-center justify-center gap-1.5 mb-4">
          {Array.from({ length: totalSteps }).map((_, i) => (
            <div
              key={i}
              className={`h-1.5 rounded-full transition-all ${
                i === currentIndex
                  ? "w-6 bg-primary"
                  : i < currentIndex
                  ? "w-2 bg-primary/50"
                  : "w-2 bg-muted"
              }`}
            />
          ))}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2">
          {currentIndex > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={onPrev}
              className="flex-1"
            >
              <ChevronLeft className="w-4 h-4 mr-1" />
              Back
            </Button>
          )}
          <Button
            size="sm"
            onClick={onNext}
            className={`flex-1 ${currentIndex === 0 ? "w-full" : ""} bg-gradient-primary`}
          >
            {isLastStep ? (
              <>
                <Sparkles className="w-4 h-4 mr-1" />
                Finish Tour
              </>
            ) : (
              <>
                Next
                <ChevronRight className="w-4 h-4 ml-1" />
              </>
            )}
          </Button>
        </div>

        {currentIndex === 0 && (
          <button
            onClick={onSkip}
            className="w-full mt-3 text-xs text-muted-foreground hover:text-foreground transition-colors"
          >
            Skip tour
          </button>
        )}
      </div>
    </motion.div>
  );
}

export function GuidedTourOverlay() {
  const {
    isActive,
    currentStep,
    totalSteps,
    getCurrentStep,
    nextStep,
    prevStep,
    skipTour,
  } = useGuidedTour();

  const [spotlightPosition, setSpotlightPosition] = useState<SpotlightPosition | null>(null);
  const step = getCurrentStep();

  // Update spotlight position when step changes
  useEffect(() => {
    if (!step) {
      setSpotlightPosition(null);
      return;
    }

    const updatePosition = () => {
      const element = document.querySelector(step.target);
      if (element) {
        const rect = element.getBoundingClientRect();
        setSpotlightPosition({
          top: rect.top,
          left: rect.left,
          width: rect.width,
          height: rect.height,
        });

        // Scroll element into view if needed
        element.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    };

    // Small delay to allow DOM to settle
    const timer = setTimeout(updatePosition, 100);

    // Update on resize
    window.addEventListener("resize", updatePosition);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("resize", updatePosition);
    };
  }, [step]);

  if (!isActive || !step) return null;

  return createPortal(
    <AnimatePresence>
      <div className="tour-overlay">
        <TourSpotlight position={spotlightPosition} />
        <TourTooltip
          step={step}
          position={spotlightPosition}
          currentIndex={currentStep}
          totalSteps={totalSteps}
          onNext={nextStep}
          onPrev={prevStep}
          onSkip={skipTour}
        />
      </div>
    </AnimatePresence>,
    document.body
  );
}

// Start tour button component
export function StartTourButton({ variant = "default" }: { variant?: "default" | "compact" }) {
  const { startTour, hasCompletedTour } = useGuidedTour();

  if (variant === "compact") {
    return (
      <Button
        variant="ghost"
        size="sm"
        onClick={startTour}
        className="text-muted-foreground hover:text-foreground gap-1"
      >
        <Play className="w-3 h-3" />
        <span className="text-xs">Tour</span>
      </Button>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.5 }}
    >
      <Button
        variant="outline"
        size="sm"
        onClick={startTour}
        className="gap-2 border-primary/30 text-primary hover:bg-primary/10"
      >
        <Play className="w-4 h-4" />
        {hasCompletedTour ? "Replay Tour" : "Take a Tour"}
      </Button>
    </motion.div>
  );
}
