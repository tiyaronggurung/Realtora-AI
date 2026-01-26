import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Play,
  Pause,
  RotateCcw,
  Check,
  Sparkles,
  Instagram,
  Facebook,
  Video,
  MessageSquare,
  Calendar,
  TrendingUp,
  Image,
  Images,
  Loader2,
  PenLine,
  Send,
} from "lucide-react";

interface DemoModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const demoSteps = [
  {
    title: "Enter Your Prompt",
    description: "Tell AI what content you want",
    icon: MessageSquare,
  },
  {
    title: "Select Your Media",
    description: "Choose photos or videos from your library",
    icon: Image,
  },
  {
    title: "Choose Post Type",
    description: "Pick image, reel, or carousel format",
    icon: Video,
  },
  {
    title: "AI Generates Content",
    description: "Watch AI craft your hook & caption",
    icon: Sparkles,
  },
  {
    title: "Review Impact Score",
    description: "See predicted engagement",
    icon: TrendingUp,
  },
  {
    title: "Schedule & Post",
    description: "Auto-post to all platforms",
    icon: Calendar,
  },
];

const contentTypes = [
  { id: "post", label: "Image Post", icon: Image, color: "bg-primary" },
  { id: "reel", label: "Video Reel", icon: Video, color: "bg-accent" },
  { id: "carousel", label: "Carousel", icon: Images, color: "bg-success" },
];

const demoContent = {
  prompt: "Interest rates just dropped to 6.2% - what buyers need to know NOW",
  hook: "🚨 Interest rates just dropped to 6.2% — Here's what that means for YOU",
  caption: `This is the news buyers have been waiting for.

The Fed just signaled more cuts coming in 2025.

Here's the math:
📊 At 7.5% → $350K = $2,447/month
📊 At 6.2% → $350K = $2,145/month

That's $302/month savings!

📩 DM me "RATES" for lender options.`,
  hashtags: ["#InterestRates", "#HomeBuyers", "#MortgageRates", "#2025Housing"],
  score: 94,
};

const generatingSteps = [
  "Analyzing topic...",
  "Crafting hook...",
  "Writing caption...",
  "Adding hashtags...",
  "Calculating score...",
];

export function DemoModal({ open, onOpenChange }: DemoModalProps) {
  const [currentStep, setCurrentStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  
  // Preview states
  const [selectedType, setSelectedType] = useState("reel");
  const [displayText, setDisplayText] = useState("");
  const [generatingStep, setGeneratingStep] = useState(0);
  const [streamedHook, setStreamedHook] = useState("");
  const [streamedCaption, setStreamedCaption] = useState("");
  const [streamedHashtags, setStreamedHashtags] = useState<string[]>([]);
  const [showScore, setShowScore] = useState(false);

  const handleReset = () => {
    setCurrentStep(0);
    setIsPlaying(false);
    setSelectedType("reel");
    setDisplayText("");
    setGeneratingStep(0);
    setStreamedHook("");
    setStreamedCaption("");
    setStreamedHashtags([]);
    setShowScore(false);
  };

  const handlePlay = () => {
    if (currentStep >= demoSteps.length - 1) {
      handleReset();
    }
    setIsPlaying(true);
  };

  useEffect(() => {
    if (!open) handleReset();
  }, [open]);

  // Main demo progression
  useEffect(() => {
    if (!isPlaying || !open) return;

    // Step 0: Typing the prompt
    if (currentStep === 0) {
      let charIndex = 0;
      const typeInterval = setInterval(() => {
        if (charIndex <= demoContent.prompt.length) {
          setDisplayText(demoContent.prompt.slice(0, charIndex));
          charIndex++;
        } else {
          clearInterval(typeInterval);
          setTimeout(() => setCurrentStep(1), 800);
        }
      }, 30);
      return () => clearInterval(typeInterval);
    }

    // Step 1: Media selection (brief pause)
    if (currentStep === 1) {
      const timer = setTimeout(() => setCurrentStep(2), 1500);
      return () => clearTimeout(timer);
    }

    // Step 2: Post type selection (brief pause)
    if (currentStep === 2) {
      const timer = setTimeout(() => setCurrentStep(3), 1200);
      return () => clearTimeout(timer);
    }

    // Step 3: Generating content
    if (currentStep === 3) {
      let step = 0;
      const stepInterval = setInterval(() => {
        setGeneratingStep(step);
        step++;
        if (step >= generatingSteps.length) {
          clearInterval(stepInterval);
          setTimeout(() => setCurrentStep(4), 500);
        }
      }, 400);
      return () => clearInterval(stepInterval);
    }

    // Step 4: Streaming content (Review Impact Score)
    if (currentStep === 4) {
      const hookWords = demoContent.hook.split(" ");
      const captionWords = demoContent.caption.split(" ");
      let hookIndex = 0;
      let captionIndex = 0;
      let hashtagIndex = 0;
      let phase: "hook" | "caption" | "hashtags" | "score" = "hook";

      const streamInterval = setInterval(() => {
        if (phase === "hook") {
          if (hookIndex < hookWords.length) {
            setStreamedHook(hookWords.slice(0, hookIndex + 1).join(" "));
            hookIndex++;
          } else {
            phase = "caption";
          }
        } else if (phase === "caption") {
          if (captionIndex < captionWords.length) {
            const wordsToAdd = Math.min(3, captionWords.length - captionIndex);
            captionIndex += wordsToAdd;
            setStreamedCaption(captionWords.slice(0, captionIndex).join(" "));
          } else {
            phase = "hashtags";
          }
        } else if (phase === "hashtags") {
          if (hashtagIndex < demoContent.hashtags.length) {
            setStreamedHashtags(demoContent.hashtags.slice(0, hashtagIndex + 1));
            hashtagIndex++;
          } else {
            phase = "score";
            setShowScore(true);
            clearInterval(streamInterval);
            setTimeout(() => setCurrentStep(5), 1500);
          }
        }
      }, 50);
      return () => clearInterval(streamInterval);
    }

    // Step 5: Done
    if (currentStep === 5) {
      setIsPlaying(false);
    }
  }, [currentStep, isPlaying, open]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl">
            <Sparkles className="w-5 h-5 text-primary" />
            Interactive Product Demo
          </DialogTitle>
        </DialogHeader>

        <div className="grid md:grid-cols-2 gap-6 mt-4">
          {/* Left: Steps Roadmap */}
          <div className="space-y-3">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-foreground">How It Works</h3>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleReset}
                  disabled={currentStep === 0 && !isPlaying}
                >
                  <RotateCcw className="w-4 h-4" />
                </Button>
                <Button
                  size="sm"
                  onClick={isPlaying ? () => setIsPlaying(false) : handlePlay}
                  className="bg-primary hover:bg-primary/90"
                >
                  {isPlaying ? (
                    <Pause className="w-4 h-4 mr-1" />
                  ) : (
                    <Play className="w-4 h-4 mr-1" />
                  )}
                  {isPlaying ? "Pause" : "Play Demo"}
                </Button>
              </div>
            </div>

            {demoSteps.map((step, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0.5 }}
                animate={{
                  opacity: currentStep >= index ? 1 : 0.5,
                  scale: currentStep === index ? 1.02 : 1,
                }}
                className={`p-4 rounded-xl border-2 transition-all ${
                  currentStep === index
                    ? "border-primary bg-primary/5"
                    : currentStep > index
                    ? "border-success/50 bg-success/5"
                    : "border-border bg-secondary/30"
                }`}
              >
                <div className="flex items-start gap-3">
                  <div
                    className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
                      currentStep > index
                        ? "bg-success text-white"
                        : currentStep === index
                        ? "bg-primary text-white"
                        : "bg-muted text-muted-foreground"
                    }`}
                  >
                    {currentStep > index ? (
                      <Check className="w-5 h-5" />
                    ) : (
                      <step.icon className="w-5 h-5" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="font-medium text-foreground">{step.title}</h4>
                    <p className="text-sm text-muted-foreground">{step.description}</p>
                  </div>
                  {currentStep === index && isPlaying && (
                    <motion.div
                      animate={{ scale: [1, 1.2, 1] }}
                      transition={{ duration: 1, repeat: Infinity }}
                      className="w-2 h-2 rounded-full bg-primary shrink-0"
                    />
                  )}
                </div>
              </motion.div>
            ))}
          </div>

          {/* Right: Live Preview */}
          <div className="bg-card border border-border rounded-2xl overflow-hidden">
            {/* Preview Header */}
            <div className="h-10 bg-secondary/50 flex items-center justify-between px-4 border-b border-border">
              <div className="flex items-center gap-2">
                <div className="flex gap-1.5">
                  <div className="w-2.5 h-2.5 rounded-full bg-destructive" />
                  <div className="w-2.5 h-2.5 rounded-full bg-warning" />
                  <div className="w-2.5 h-2.5 rounded-full bg-success" />
                </div>
                <span className="text-xs font-medium text-muted-foreground ml-2">Live Preview</span>
              </div>
              <Badge variant="outline" className="text-[10px] border-success/50 text-success">
                <span className="w-1.5 h-1.5 rounded-full bg-success mr-1 animate-pulse" />
                LIVE
              </Badge>
            </div>

            {/* Preview Content */}
            <div className="p-4 space-y-4 max-h-[500px] overflow-y-auto">
              {/* Step 0: Typing Prompt */}
              <AnimatePresence mode="wait">
                {currentStep === 0 && (
                  <motion.div
                    key="prompt"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="space-y-4"
                  >
                    <div className="bg-secondary/30 rounded-lg p-3 border border-border">
                      <p className="text-sm text-foreground">
                        {displayText || (isPlaying ? "" : "Click Play to start")}
                        {isPlaying && (
                          <motion.span
                            animate={{ opacity: [1, 0] }}
                            transition={{ duration: 0.5, repeat: Infinity }}
                            className="inline-block w-0.5 h-4 bg-primary ml-0.5 align-middle"
                          />
                        )}
                      </p>
                    </div>
                  </motion.div>
                )}

                {/* Step 1: Media Selection */}
                {currentStep === 1 && (
                  <motion.div
                    key="media"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="text-center py-4"
                  >
                    <div className="grid grid-cols-3 gap-2 mb-4">
                      {[1, 2, 3].map((i) => (
                        <motion.div
                          key={i}
                          animate={isPlaying ? { scale: [1, 1.05, 1], borderColor: i === 2 ? "hsl(var(--primary))" : "hsl(var(--border))" } : {}}
                          transition={{ duration: 0.5, delay: i * 0.2 }}
                          className={`aspect-square rounded-lg bg-secondary/50 border-2 ${i === 2 ? "border-primary" : "border-border"}`}
                        />
                      ))}
                    </div>
                    <p className="text-sm text-muted-foreground">Selecting media...</p>
                  </motion.div>
                )}

                {/* Step 2: Post Type Selection */}
                {currentStep === 2 && (
                  <motion.div
                    key="postType"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="space-y-4"
                  >
                    <div className="grid grid-cols-3 gap-2">
                      {contentTypes.map((type, index) => (
                        <motion.div
                          key={type.id}
                          initial={{ scale: 1 }}
                          animate={isPlaying && type.id === selectedType ? { scale: [1, 1.05, 1], borderColor: "hsl(var(--primary))" } : {}}
                          transition={{ duration: 0.3, delay: index * 0.15 }}
                          className={`p-3 rounded-lg border text-center ${
                            selectedType === type.id ? "bg-primary/10 border-primary" : "bg-secondary/30 border-border"
                          }`}
                        >
                          <type.icon className="w-5 h-5 mx-auto mb-1 text-muted-foreground" />
                          <span className="text-xs">{type.label}</span>
                        </motion.div>
                      ))}
                    </div>
                    <p className="text-sm text-muted-foreground text-center">Choosing post type...</p>
                  </motion.div>
                )}

                {/* Step 3: Generating */}
                {currentStep === 3 && (
                  <motion.div
                    key="generating"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="py-4"
                  >
                    <div className="flex items-center gap-2 mb-4">
                      <Loader2 className="w-4 h-4 text-primary animate-spin" />
                      <span className="text-sm font-medium text-primary">Generating...</span>
                    </div>
                    <div className="space-y-2">
                      {generatingSteps.map((step, index) => (
                        <motion.div
                          key={step}
                          initial={{ opacity: 0.3 }}
                          animate={{ opacity: generatingStep >= index ? 1 : 0.3 }}
                          className="flex items-center gap-2 text-sm"
                        >
                          {generatingStep > index ? (
                            <Check className="w-3 h-3 text-success" />
                          ) : (
                            <div className={`w-3 h-3 rounded-full ${generatingStep === index ? "bg-primary animate-pulse" : "bg-muted"}`} />
                          )}
                          <span>{step}</span>
                        </motion.div>
                      ))}
                    </div>
                  </motion.div>
                )}

                {/* Step 4 & 5: Streaming Content & Schedule */}
                {(currentStep === 4 || currentStep === 5) && (
                  <motion.div
                    key="content"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="space-y-3"
                  >
                    {/* Hook */}
                    {streamedHook && (
                      <div className="bg-primary/5 rounded-lg p-3 border border-primary/20">
                        <div className="flex items-center gap-1 mb-1">
                          <Sparkles className="w-3 h-3 text-primary" />
                          <span className="text-[10px] font-medium text-primary uppercase">Hook</span>
                        </div>
                        <p className="text-sm font-semibold text-foreground">{streamedHook}</p>
                      </div>
                    )}

                    {/* Caption */}
                    {streamedCaption && (
                      <div className="bg-secondary/30 rounded-lg p-3 border border-border">
                        <div className="flex items-center gap-1 mb-1">
                          <PenLine className="w-3 h-3 text-muted-foreground" />
                          <span className="text-[10px] font-medium text-muted-foreground uppercase">Caption</span>
                        </div>
                        <p className="text-xs text-foreground whitespace-pre-line">{streamedCaption}</p>
                      </div>
                    )}

                    {/* Hashtags */}
                    {streamedHashtags.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {streamedHashtags.map((tag) => (
                          <span key={tag} className="text-xs text-primary">{tag}</span>
                        ))}
                      </div>
                    )}

                    {/* Score */}
                    {showScore && (
                      <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="flex items-center justify-between bg-success/10 rounded-lg p-3 border border-success/30"
                      >
                        <div className="flex items-center gap-2">
                          <TrendingUp className="w-5 h-5 text-success" />
                          <div>
                            <p className="text-[10px] text-muted-foreground">Impact Score</p>
                            <p className="text-lg font-bold text-success">{demoContent.score}/100</p>
                          </div>
                        </div>
                        <div className="flex gap-1">
                          <Instagram className="w-4 h-4 text-accent" />
                          <Facebook className="w-4 h-4 text-primary" />
                        </div>
                      </motion.div>
                    )}

                    {/* Scheduled */}
                    {currentStep === 5 && (
                      <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 0.3 }}
                        className="flex items-center gap-2 text-success text-sm"
                      >
                        <Check className="w-4 h-4" />
                        <span>Scheduled for Tuesday 7PM</span>
                      </motion.div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>

        {/* CTA */}
        <div className="mt-6 text-center">
          <Button
            size="lg"
            className="bg-gradient-accent text-white shadow-lg"
            onClick={() => {
              onOpenChange(false);
              window.location.href = "/signup";
            }}
          >
            <Sparkles className="w-4 h-4 mr-2" />
            Start Your Free Trial
          </Button>
          <p className="text-xs text-muted-foreground mt-2">
            No credit card required • 7-day free trial
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
