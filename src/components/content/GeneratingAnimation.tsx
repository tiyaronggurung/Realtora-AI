import { motion } from "framer-motion";
import { Check, Image, Loader2, Video, X } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useEffect, useState } from "react";

interface GeneratingAnimationProps {
  generatingStep: number;
  generatingSteps: string[];
  onCancel: () => void;
  contentType?: string;
  pollingStatus?: "pending" | "processing" | "completed" | null;
}

// AI Reels 3-step progress indicator
function AIReelsProgressSteps({ 
  pollingStatus,
}: { 
  pollingStatus?: "pending" | "processing" | "completed" | null;
}) {
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [currentStep, setCurrentStep] = useState(0);

  // Timer to track elapsed time
  useEffect(() => {
    const interval = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  // Determine current step based on polling status and elapsed time
  useEffect(() => {
    if (pollingStatus === "completed") {
      setCurrentStep(2); // Finalizing
    } else if (pollingStatus === "processing" || elapsedSeconds >= 5) {
      setCurrentStep(1); // Generating video
    } else {
      setCurrentStep(0); // Sending request
    }
  }, [pollingStatus, elapsedSeconds]);

  const steps = [
    { label: "Sending request", minTime: 0 },
    { label: "Generating video", minTime: 5 },
    { label: "Finalizing", minTime: null },
  ];

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return mins > 0 ? `${mins}m ${secs}s` : `${secs}s`;
  };

  return (
    <div className="space-y-4 max-w-xs mx-auto">
      {/* Progress Steps */}
      <div className="space-y-3">
        {steps.map((step, index) => {
          const isCompleted = currentStep > index;
          const isActive = currentStep === index;
          const isPending = currentStep < index;

          return (
            <motion.div
              key={index}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.1 }}
              className="flex items-center gap-3"
            >
              {/* Step indicator */}
              <div className="relative flex items-center justify-center">
                {isCompleted ? (
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    className="w-6 h-6 rounded-full bg-success flex items-center justify-center"
                  >
                    <Check className="w-3.5 h-3.5 text-success-foreground" />
                  </motion.div>
                ) : isActive ? (
                  <div className="w-6 h-6 rounded-full bg-accent/20 border-2 border-accent flex items-center justify-center">
                    <Loader2 className="w-3.5 h-3.5 text-accent animate-spin" />
                  </div>
                ) : (
                  <div className="w-6 h-6 rounded-full border-2 border-muted-foreground/30 flex items-center justify-center">
                    <span className="text-xs text-muted-foreground">{index + 1}</span>
                  </div>
                )}
                
                {/* Connecting line */}
                {index < steps.length - 1 && (
                  <div 
                    className={`absolute top-6 left-1/2 -translate-x-1/2 w-0.5 h-4 ${
                      isCompleted ? "bg-success" : "bg-muted-foreground/20"
                    }`}
                  />
                )}
              </div>

              {/* Step label */}
              <div className="flex-1">
                <span 
                  className={`text-sm font-medium ${
                    isCompleted 
                      ? "text-success" 
                      : isActive 
                        ? "text-foreground" 
                        : "text-muted-foreground"
                  }`}
                >
                  {step.label}
                </span>
                {isActive && (
                  <motion.span
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="ml-2 text-xs text-muted-foreground"
                  >
                    {index === 1 && "~1-2 min"}
                  </motion.span>
                )}
              </div>

              {/* Status indicator */}
              {isActive && (
                <motion.div
                  animate={{ opacity: [0.5, 1, 0.5] }}
                  transition={{ duration: 1.5, repeat: Infinity }}
                  className="w-2 h-2 rounded-full bg-accent"
                />
              )}
            </motion.div>
          );
        })}
      </div>

      {/* Elapsed time */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5 }}
        className="text-center pt-2 border-t border-border/50"
      >
        <span className="text-xs text-muted-foreground">
          Time elapsed: {formatTime(elapsedSeconds)}
        </span>
      </motion.div>
    </div>
  );
}

export function GeneratingAnimation({
  generatingStep,
  generatingSteps,
  onCancel,
  contentType = "image",
  pollingStatus,
}: GeneratingAnimationProps) {
  const isAIReel = contentType === "ai-reel";
  
  // AI Reels have different status messages for the cycling text
  const statusMessages = isAIReel 
    ? [
        "Uploading your image...",
        "AI is analyzing the scene...", 
        "Generating motion effects...",
        "Creating cinematic video...",
        "Almost ready..."
      ]
    : [
        "Analyzing your prompt...", 
        "Crafting viral hooks...", 
        "Generating AI images...", 
        "Optimizing for engagement...", 
        "Finalizing content..."
      ];

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
      <Card className="border-2 border-accent/30">
        <CardContent className="p-8">
          {/* RealTora Logo Loading Animation */}
          <div className="flex flex-col items-center justify-center mb-8">
            <div className="relative w-32 h-28 flex items-center justify-center">
              {/* RealTora logo - cropped to show house icon + RealTora text, hide AIE */}
              <div className="absolute inset-0 overflow-hidden">
                <img 
                  src="/assets/realtora-logo.png" 
                  alt="RealTora" 
                  className="w-32 h-36 object-cover object-top"
                />
              </div>
              
              {/* SVG overlay - traces exactly on the logo lines */}
              <svg 
                className="absolute inset-0 w-full h-full"
                viewBox="0 0 128 96"
                style={{ overflow: 'visible' }}
              >
                <defs>
                  <linearGradient id="traceGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#5BCCE8" />
                    <stop offset="50%" stopColor="#1E4D8C" />
                    <stop offset="100%" stopColor="#5BCCE8" />
                  </linearGradient>
                  <filter id="traceGlow" x="-100%" y="-100%" width="300%" height="300%">
                    <feGaussianBlur stdDeviation="2" result="coloredBlur"/>
                    <feMerge>
                      <feMergeNode in="coloredBlur"/>
                      <feMergeNode in="coloredBlur"/>
                      <feMergeNode in="SourceGraphic"/>
                    </feMerge>
                  </filter>
                </defs>
                
                {/* Exact logo path - matches the house icon lines precisely */}
                <motion.path
                  d="M 28 72 L 28 42 L 64 12 L 100 42 L 100 72 M 52 38 L 52 58 M 76 38 L 76 58"
                  fill="none"
                  stroke="url(#traceGradient)"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  filter="url(#traceGlow)"
                  strokeDasharray="40 260"
                  initial={{ strokeDashoffset: 0 }}
                  animate={{ strokeDashoffset: -300 }}
                  transition={{ 
                    duration: 1.5,
                    repeat: Infinity,
                    ease: "linear"
                  }}
                />
              </svg>
            </div>
            
            {/* Cycling status words */}
            <div className="h-6 overflow-hidden">
              <motion.div
                animate={{ y: [0, -24, -48, -72, -96, 0] }}
                transition={{ 
                  duration: isAIReel ? 20 : 8, // AI Reels take longer, slower cycling
                  repeat: Infinity, 
                  ease: "easeInOut",
                  times: [0, 0.2, 0.4, 0.6, 0.8, 1]
                }}
                className="flex flex-col items-center gap-0"
              >
                {statusMessages.map((text, i) => (
                  <span key={i} className="text-muted-foreground text-sm h-6 flex items-center">
                    {text}
                  </span>
                ))}
              </motion.div>
            </div>
          </div>

          {/* Preview Grid - different for AI Reels vs other content */}
          {isAIReel ? (
            // AI Reel: Single video preview + 3-step progress
            <div className="space-y-6">
              <div className="flex justify-center">
                <motion.div
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="relative w-32 aspect-[9/16] rounded-lg overflow-hidden bg-gradient-to-br from-primary/10 via-accent/10 to-primary/5 border border-border"
                >
                  {/* Shimmer */}
                  <motion.div
                    animate={{ y: ["-100%", "100%"] }}
                    transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                    className="absolute inset-0 bg-gradient-to-b from-transparent via-white/20 to-transparent"
                  />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <motion.div
                      animate={{ 
                        scale: [1, 1.1, 1],
                        opacity: [0.5, 0.8, 0.5]
                      }}
                      transition={{ duration: 2, repeat: Infinity }}
                    >
                      <Video className="w-8 h-8 text-primary/50" />
                    </motion.div>
                  </div>
                  <div className="absolute bottom-2 inset-x-2">
                    <div className="bg-black/50 rounded px-2 py-1 text-center">
                      <span className="text-xs text-white/80">9:16 AI Reel</span>
                    </div>
                  </div>
                </motion.div>
              </div>
              
              {/* 3-Step Progress Indicator for AI Reels */}
              <AIReelsProgressSteps pollingStatus={pollingStatus} />
            </div>
          ) : (
            // Standard: 5 image preview grid + original steps
            <>
              <div className="grid grid-cols-5 gap-2 mb-6">
                {[0, 1, 2, 3, 4].map((index) => (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.5 + index * 0.1 }}
                    className="relative aspect-square rounded-lg overflow-hidden bg-gradient-to-br from-primary/10 via-accent/10 to-primary/5 border border-border"
                  >
                    {/* Shimmer */}
                    <motion.div
                      animate={{ x: ["-100%", "100%"] }}
                      transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut", delay: index * 0.2 }}
                      className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent"
                    />
                    <div className="absolute inset-0 flex items-center justify-center">
                      {generatingStep >= 4 ? (
                        <motion.div
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          transition={{ type: "spring", stiffness: 300 }}
                        >
                          <Check className="w-5 h-5 text-success" />
                        </motion.div>
                      ) : (
                        <motion.div
                          animate={{ opacity: [0.3, 0.7, 0.3] }}
                          transition={{ duration: 1.5, repeat: Infinity }}
                        >
                          <Image className="w-5 h-5 text-muted-foreground/50" />
                        </motion.div>
                      )}
                    </div>
                    <div className="absolute bottom-1 inset-x-1">
                      <div className="bg-black/40 rounded px-1 py-0.5 text-center">
                        <span className="text-[10px] text-white/70">{index + 1}</span>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>

              <div className="space-y-3 max-w-sm mx-auto">
                {generatingSteps.map((stepText, index) => (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{
                      opacity: generatingStep >= index ? 1 : 0.3,
                      x: generatingStep >= index ? 0 : -10,
                    }}
                    className="flex items-center gap-3 text-sm"
                  >
                    {generatingStep > index ? (
                      <Check className="w-4 h-4 text-success" />
                    ) : generatingStep === index ? (
                      <Loader2 className="w-4 h-4 text-accent animate-spin" />
                    ) : (
                      <div className="w-4 h-4 rounded-full border border-muted-foreground/30" />
                    )}
                    <span className={generatingStep >= index ? "text-foreground" : "text-muted-foreground"}>
                      {stepText}
                    </span>
                  </motion.div>
                ))}
              </div>
            </>
          )}
          
          {/* Cancel Button */}
          <div className="mt-6 text-center">
            <Button
              variant="ghost"
              size="sm"
              onClick={onCancel}
              className="text-muted-foreground hover:text-destructive"
            >
              <X className="w-4 h-4 mr-2" />
              Stop generating
            </Button>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}