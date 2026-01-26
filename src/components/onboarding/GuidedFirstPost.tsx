import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, ArrowRight, X, Image, Lightbulb, Send, CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";

interface GuidedFirstPostProps {
  isOpen: boolean;
  onClose: () => void;
  onComplete: (scheduledDate?: Date) => void;
}

const quickTopics = [
  { label: "Market Update", emoji: "📊", prompt: "Share a quick market update for my local area" },
  { label: "Buyer Tip", emoji: "💡", prompt: "Give first-time buyers one helpful tip" },
  { label: "Home Feature", emoji: "🏡", prompt: "Highlight a beautiful home feature" },
  { label: "Just Listed", emoji: "🔑", prompt: "Announce a new listing coming soon" },
];

export function GuidedFirstPost({ isOpen, onClose, onComplete }: GuidedFirstPostProps) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [prompt, setPrompt] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedContent, setGeneratedContent] = useState<any>(null);
  const [isScheduling, setIsScheduling] = useState(false);

  // Reset state when opened
  useEffect(() => {
    if (isOpen) {
      setStep(1);
      setPrompt("");
      setGeneratedContent(null);
    }
  }, [isOpen]);

  const selectTopic = (topic: typeof quickTopics[0]) => {
    setPrompt(topic.prompt);
    handleGenerate(topic.prompt);
  };

  const handleGenerate = async (customPrompt?: string) => {
    const promptToUse = customPrompt || prompt;
    if (!promptToUse.trim()) {
      toast.error("Please select or enter a topic");
      return;
    }

    setIsGenerating(true);
    setStep(2);

    try {
      const { data, error } = await supabase.functions.invoke("smart-content-generator", {
        body: {
          prompt: promptToUse,
          userId: user?.id,
          contentType: "image", // Default to image for simplicity
          autoSelectMedia: true,
        },
      });

      if (error) throw error;

      const options = data.options || [];
      if (options.length > 0) {
        const best = options.sort((a: any, b: any) => (b.impactScore || 0) - (a.impactScore || 0))[0];
        setGeneratedContent({
          hook: best.hook || "Your engaging hook",
          caption: best.caption || "Your caption here",
          hashtags: best.hashtags || ["RealEstate"],
          impactScore: best.impactScore || 85,
          mediaUrl: best.finalMedia || best.generatedImage || null,
        });
        setStep(3);
      }
    } catch (error) {
      console.error("Error generating:", error);
      toast.error("Generation failed. Let's try again.");
      setStep(1);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSchedule = async () => {
    if (!generatedContent || !user) return;

    setIsScheduling(true);

    try {
      // Schedule for tomorrow at 6 PM
      const scheduledDate = new Date();
      scheduledDate.setDate(scheduledDate.getDate() + 1);
      scheduledDate.setHours(18, 0, 0, 0);

      const fullCaption = generatedContent.caption + "\n\n" + 
        generatedContent.hashtags.map((h: string) => `#${h}`).join(" ");

      const { error } = await supabase.from("scheduled_posts").insert({
        user_id: user.id,
        content: generatedContent.hook,
        caption: fullCaption,
        hook: generatedContent.hook,
        topic: prompt,
        platforms: ["instagram"],
        scheduled_for: scheduledDate.toISOString(),
        status: "pending",
        media_url: generatedContent.mediaUrl || null,
      });

      if (error) throw error;

      onComplete(scheduledDate);
    } catch (error) {
      console.error("Error scheduling:", error);
      toast.error("Scheduling failed. Please try again.");
    } finally {
      setIsScheduling(false);
    }
  };

  const handleSkip = () => {
    onClose();
    navigate("/dashboard/create");
  };

  if (!isOpen) return null;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/95 backdrop-blur-xl"
    >
      <motion.div
        initial={{ scale: 0.9, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        className="w-full max-w-lg relative"
      >
        {/* Skip button */}
        <Button
          variant="ghost"
          size="sm"
          onClick={handleSkip}
          className="absolute -top-12 right-0 text-muted-foreground"
        >
          Skip for now
          <X className="w-4 h-4 ml-1" />
        </Button>

        <Card className="p-6 border-2 border-primary/20 shadow-2xl">
          {/* Progress indicator */}
          <div className="flex gap-2 mb-6">
            {[1, 2, 3].map((s) => (
              <div
                key={s}
                className={`h-1.5 flex-1 rounded-full transition-all ${
                  s <= step ? "bg-primary" : "bg-muted"
                }`}
              />
            ))}
          </div>

          <AnimatePresence mode="wait">
            {/* Step 1: Topic Selection */}
            {step === 1 && (
              <motion.div
                key="step1"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
              >
                <div className="text-center mb-6">
                  <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-4">
                    <Lightbulb className="w-8 h-8 text-primary" />
                  </div>
                  <h2 className="text-xl font-bold text-foreground mb-2">
                    Create your first post
                  </h2>
                  <p className="text-muted-foreground text-sm">
                    Pick a topic and RealTora AI will handle the rest
                  </p>
                </div>

                {/* Quick topics */}
                <div className="grid grid-cols-2 gap-3 mb-4">
                  {quickTopics.map((topic) => (
                    <button
                      key={topic.label}
                      onClick={() => selectTopic(topic)}
                      className="p-4 rounded-xl bg-secondary/50 hover:bg-secondary border border-border/50 hover:border-primary/30 transition-all text-left group"
                    >
                      <span className="text-2xl block mb-1">{topic.emoji}</span>
                      <span className="text-sm font-medium text-foreground group-hover:text-primary transition-colors">
                        {topic.label}
                      </span>
                    </button>
                  ))}
                </div>

                <div className="relative">
                  <Textarea
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    placeholder="Or describe your own topic..."
                    className="min-h-[80px] resize-none pr-12"
                  />
                  {prompt && (
                    <Button
                      size="icon"
                      onClick={() => handleGenerate()}
                      className="absolute bottom-2 right-2 h-8 w-8"
                    >
                      <ArrowRight className="w-4 h-4" />
                    </Button>
                  )}
                </div>
              </motion.div>
            )}

            {/* Step 2: Generating */}
            {step === 2 && (
              <motion.div
                key="step2"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="text-center py-8"
              >
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                  className="w-16 h-16 rounded-2xl bg-gradient-primary flex items-center justify-center mx-auto mb-4"
                >
                  <Sparkles className="w-8 h-8 text-white" />
                </motion.div>
                <h2 className="text-xl font-bold text-foreground mb-2">
                  Creating your content...
                </h2>
                <p className="text-muted-foreground text-sm">
                  RealTora AI is crafting something great
                </p>
              </motion.div>
            )}

            {/* Step 3: Preview & Schedule */}
            {step === 3 && generatedContent && (
              <motion.div
                key="step3"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
              >
                <div className="text-center mb-4">
                  <div className="w-12 h-12 rounded-xl bg-success/10 flex items-center justify-center mx-auto mb-3">
                    <CheckCircle className="w-6 h-6 text-success" />
                  </div>
                  <h2 className="text-lg font-bold text-foreground">
                    Content ready!
                  </h2>
                </div>

                {/* Preview */}
                <div className="bg-secondary/30 rounded-xl p-4 mb-4 space-y-3">
                  <div className="flex items-start gap-2">
                    <Badge className="bg-primary/10 text-primary shrink-0">Hook</Badge>
                    <p className="text-sm font-medium text-foreground">{generatedContent.hook}</p>
                  </div>
                  <p className="text-sm text-muted-foreground line-clamp-3">
                    {generatedContent.caption}
                  </p>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="text-xs">
                      Impact: {generatedContent.impactScore}/100
                    </Badge>
                    <Badge variant="outline" className="text-xs">
                      📸 Instagram
                    </Badge>
                  </div>
                </div>

                <p className="text-xs text-muted-foreground text-center mb-4">
                  Scheduled for tomorrow at 6:00 PM
                </p>

                <Button
                  onClick={handleSchedule}
                  disabled={isScheduling}
                  className="w-full bg-gradient-primary text-white shadow-glow"
                >
                  {isScheduling ? (
                    <>
                      <motion.div
                        animate={{ rotate: 360 }}
                        transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                      >
                        <Sparkles className="w-4 h-4 mr-2" />
                      </motion.div>
                      Scheduling...
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4 mr-2" />
                      Schedule My First Post
                    </>
                  )}
                </Button>
              </motion.div>
            )}
          </AnimatePresence>
        </Card>
      </motion.div>
    </motion.div>
  );
}
