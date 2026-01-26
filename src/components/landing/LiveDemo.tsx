import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Link } from "react-router-dom";
import {
  Image,
  Video,
  Images,
  Sparkles,
  Check,
  Instagram,
  Facebook,
  Clock,
  TrendingUp,
  Loader2,
  X,
  ArrowRight,
  Wand2,
  FolderOpen,
  Brain,
  RefreshCw,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";

// Content type options (matching Create page)
const contentTypes = [
  { id: "image", label: "Image Post", icon: Image, color: "bg-primary" },
  { id: "ai-reel", label: "AI Reel", icon: Wand2, color: "bg-gradient-to-r from-accent to-primary", premium: true },
  { id: "carousel", label: "Carousel", icon: Images, color: "bg-success" },
];

// Visual source options (matching Create page)
const visualSources = [
  { id: "ai", label: "Create New Visuals", icon: Wand2, description: "AI-generated images" },
  { id: "ai-select", label: "Style My Content", icon: Sparkles, description: "Enhance your photos" },
  { id: "library", label: "Choose My Media", icon: FolderOpen, description: "From your library" },
];

// Smart topic suggestions (matching SmartQuickActions style)
const topicIdeas = [
  { id: "rates", label: "Interest Rates", emoji: "📉", prompt: "Interest rates just dropped to 6.2% - what buyers need to know NOW" },
  { id: "2025", label: "2025 Forecast", emoji: "🔮", prompt: "What every buyer needs to know about the 2025 housing market" },
  { id: "listing", label: "New Listing", emoji: "🏡", prompt: "Just listed: Stunning 4BR home in Austin for under $500K" },
  { id: "firsttime", label: "First-Time Tips", emoji: "🔑", prompt: "3 mistakes first-time buyers make in today's market" },
  { id: "sold", label: "Just Sold", emoji: "🎉", prompt: "How my client beat 7 offers and won their dream home" },
  { id: "myth", label: "Myth Busting", emoji: "💡", prompt: "Stop believing this lie about buying a home in 2025" },
];

const generatedContent: Record<string, { hook: string; caption: string; score: number; hashtags: string[] }> = {
  rates: {
    hook: "🚨 Interest rates just dropped to 6.2% — Here's what that means for YOU",
    caption: `This is the news buyers have been waiting for.

The Fed just signaled more cuts coming in 2025, and mortgage rates are responding.

Here's the math that matters:

📊 At 7.5% → $350K home = $2,447/month
📊 At 6.2% → $350K home = $2,145/month

That's $302/month savings. $3,624/year.

📩 DM me "RATES" and I'll send you today's best lender options.`,
    score: 94,
    hashtags: ["#InterestRates", "#HomeBuyers", "#MortgageRates", "#2025Housing"],
  },
  "2025": {
    hook: "What EVERY buyer needs to know about 2025 → (save this)",
    caption: `The 2025 housing market is NOT what the headlines say.

1️⃣ RATES ARE TRENDING DOWN
2️⃣ INVENTORY IS FINALLY GROWING  
3️⃣ PRICE GROWTH IS SLOWING
4️⃣ BUILDERS ARE HUNGRY

The buyers winning right now are the ones who understand TODAY's market.

📌 Save this post`,
    score: 91,
    hashtags: ["#2025Housing", "#HousingMarket2025", "#HomeBuyerTips"],
  },
  listing: {
    hook: "🏡 Just listed: This one's going to go FAST",
    caption: `Stunning 4BR home in Austin just hit the market.

✨ Open concept living with natural light everywhere
✨ Chef's kitchen with quartz counters
✨ Primary suite with spa-like bathroom
✨ Walking distance to top-rated schools

Listed at $489K in a neighborhood where homes sell for $550K+

🔑 DM me "TOUR" for priority access.`,
    score: 96,
    hashtags: ["#JustListed", "#AustinRealEstate", "#DreamHome", "#NewListing"],
  },
  firsttime: {
    hook: "3 mistakes that cost first-time buyers THOUSANDS 💸",
    caption: `I've helped 50+ first-time buyers close this year.

❌ Not getting pre-approved FIRST
❌ Only looking at monthly payment
❌ Waiting for the "perfect" time

The best investment? Starting the conversation early.

📩 DM me "READY" to see what you qualify for.`,
    score: 93,
    hashtags: ["#FirstTimeHomeBuyer", "#HomeBuyingTips", "#RealEstateAdvice"],
  },
  sold: {
    hook: "How my client beat 7 offers and won their dream home 🏆",
    caption: `My clients Sarah & Mike just closed on their dream home.

They beat out 7 OTHER OFFERS.

🎯 Offered $8K over asking (not the highest)
🎯 Flexible closing date
🎯 Personal letter from Sarah

This is what working with the right agent looks like.

🔑 DM me "STRATEGY"`,
    score: 97,
    hashtags: ["#JustSold", "#DreamHome", "#ClientLove", "#ClosingDay"],
  },
  myth: {
    hook: "Stop believing this LIE about buying a home in 2025 🛑",
    caption: `"I'm waiting for the market to crash."

Let me show you why this mindset is costing you money:

📊 Home prices have NEVER dropped more than 10% nationally
📊 Average homeowner gains $50K+ in equity over 5 years
📊 Rent increases 3-5% annually — money you'll never see again

The market doesn't care about your timeline.

📩 DM me "TRUTH" for a no-BS market analysis.`,
    score: 95,
    hashtags: ["#HousingMyth", "#RealEstateTruth", "#StopRenting"],
  },
};

const generatingSteps = [
  "Analyzing your topic...",
  "Crafting the perfect hook...",
  "Writing engaging caption...",
  "Optimizing for engagement...",
  "Calculating impact score...",
];

export function LiveDemo() {
  const [selectedType, setSelectedType] = useState<string>("image");
  const [selectedSource, setSelectedSource] = useState<string>("ai");
  const [selectedTopicIndex, setSelectedTopicIndex] = useState(0);
  const [displayText, setDisplayText] = useState("");
  const [isTyping, setIsTyping] = useState(true);
  const [phase, setPhase] = useState<"typing" | "selecting" | "generating" | "streaming" | "done">("typing");
  const [generatingStep, setGeneratingStep] = useState(0);
  
  // Streaming state
  const [streamedHook, setStreamedHook] = useState("");
  const [streamedCaption, setStreamedCaption] = useState("");
  const [streamedHashtags, setStreamedHashtags] = useState<string[]>([]);
  const [showScore, setShowScore] = useState(false);

  const currentPrompt = topicIdeas[selectedTopicIndex].prompt;
  const currentTopicId = topicIdeas[selectedTopicIndex].id;
  const content = generatedContent[currentTopicId] || generatedContent.rates;

  // Handle topic selection
  const handleTopicSelect = (index: number) => {
    setSelectedTopicIndex(index);
    setPhase("typing");
    setDisplayText("");
    setIsTyping(true);
    setGeneratingStep(0);
    setStreamedHook("");
    setStreamedCaption("");
    setStreamedHashtags([]);
    setShowScore(false);
  };

  // Auto-typing effect
  useEffect(() => {
    if (phase !== "typing") return;

    let charIndex = 0;
    let timeoutId: NodeJS.Timeout;

    if (isTyping) {
      const typeNextChar = () => {
        if (charIndex <= currentPrompt.length) {
          setDisplayText(currentPrompt.slice(0, charIndex));
          charIndex++;
          timeoutId = setTimeout(typeNextChar, 35);
        } else {
          timeoutId = setTimeout(() => {
            setPhase("selecting");
          }, 800);
        }
      };
      typeNextChar();
    }

    return () => clearTimeout(timeoutId);
  }, [phase, currentPrompt, isTyping]);

  // Auto-select content type
  useEffect(() => {
    if (phase !== "selecting") return;

    const types = ["image", "ai-reel", "carousel"];
    let index = 0;
    
    const cycleInterval = setInterval(() => {
      setSelectedType(types[index % 3]);
      index++;
      if (index > 5) {
        clearInterval(cycleInterval);
        setSelectedType("image");
        setTimeout(() => setPhase("generating"), 400);
      }
    }, 250);

    return () => clearInterval(cycleInterval);
  }, [phase]);

  // Generation animation
  useEffect(() => {
    if (phase !== "generating") return;

    let step = 0;
    const stepInterval = setInterval(() => {
      setGeneratingStep(step);
      step++;
      if (step >= generatingSteps.length) {
        clearInterval(stepInterval);
        setTimeout(() => setPhase("streaming"), 400);
      }
    }, 500);

    return () => clearInterval(stepInterval);
  }, [phase]);

  // Streaming content effect
  useEffect(() => {
    if (phase !== "streaming") return;

    const hookWords = content.hook.split(" ");
    const captionWords = content.caption.split(" ");
    let hookIndex = 0;
    let captionIndex = 0;
    let hashtagIndex = 0;
    let currentPhase: "hook" | "caption" | "hashtags" | "score" = "hook";

    const streamInterval = setInterval(() => {
      if (currentPhase === "hook") {
        if (hookIndex < hookWords.length) {
          setStreamedHook(hookWords.slice(0, hookIndex + 1).join(" "));
          hookIndex++;
        } else {
          currentPhase = "caption";
        }
      } else if (currentPhase === "caption") {
        if (captionIndex < captionWords.length) {
          const wordsToAdd = Math.min(4, captionWords.length - captionIndex);
          captionIndex += wordsToAdd;
          setStreamedCaption(captionWords.slice(0, captionIndex).join(" "));
        } else {
          currentPhase = "hashtags";
        }
      } else if (currentPhase === "hashtags") {
        if (hashtagIndex < content.hashtags.length) {
          setStreamedHashtags(content.hashtags.slice(0, hashtagIndex + 1));
          hashtagIndex++;
        } else {
          currentPhase = "score";
          setShowScore(true);
          clearInterval(streamInterval);
          setTimeout(() => setPhase("done"), 1200);
        }
      }
    }, 45);

    return () => clearInterval(streamInterval);
  }, [phase, content]);

  // Auto-loop to next topic
  useEffect(() => {
    if (phase !== "done") return;

    const resetTimeout = setTimeout(() => {
      const nextIndex = (selectedTopicIndex + 1) % topicIdeas.length;
      setSelectedTopicIndex(nextIndex);
      setPhase("typing");
      setDisplayText("");
      setIsTyping(true);
      setGeneratingStep(0);
      setStreamedHook("");
      setStreamedCaption("");
      setStreamedHashtags([]);
      setShowScore(false);
    }, 3500);

    return () => clearTimeout(resetTimeout);
  }, [phase, selectedTopicIndex]);

  return (
    <div className="relative max-w-4xl mx-auto px-2 sm:px-0">
      {/* Animated glow effect */}
      <motion.div 
        className="absolute -inset-4 bg-gradient-to-r from-primary/30 via-accent/20 to-primary/30 rounded-[2rem] blur-2xl hidden sm:block"
        animate={{ 
          opacity: [0.3, 0.5, 0.3],
          scale: [1, 1.02, 1],
        }}
        transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
      />
      
      {/* Main Container */}
      <div className="relative bg-card/95 backdrop-blur-2xl border border-border/40 rounded-2xl sm:rounded-3xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="h-12 sm:h-14 bg-secondary/40 backdrop-blur-sm flex items-center justify-between px-4 sm:px-6 border-b border-border/30">
          <div className="flex items-center gap-3">
            <div className="flex gap-2">
              <motion.div className="w-3 h-3 rounded-full bg-destructive/80" whileHover={{ scale: 1.2 }} />
              <motion.div className="w-3 h-3 rounded-full bg-warning/80" whileHover={{ scale: 1.2 }} />
              <motion.div className="w-3 h-3 rounded-full bg-success/80" whileHover={{ scale: 1.2 }} />
            </div>
            <div className="h-4 w-px bg-border/50 ml-1" />
            <span className="text-sm font-semibold text-foreground">RealTora AI</span>
          </div>
          <div className="flex items-center gap-2">
            <motion.div 
              className="w-2 h-2 rounded-full bg-success"
              animate={{ scale: [1, 1.3, 1], opacity: [1, 0.6, 1] }}
              transition={{ duration: 2, repeat: Infinity }}
            />
            <span className="text-xs font-semibold text-success uppercase tracking-wide">Live</span>
          </div>
        </div>

        <div className="p-4 sm:p-6 space-y-4">
          {/* Prompt Card (matching Create page) */}
          <Card className="border border-border shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold text-foreground">
                What would you like to post about?
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Smart Quick Actions (matching Create page) */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Brain className="w-3.5 h-3.5 text-accent" />
                    <span className="text-xs font-medium text-muted-foreground">Smart ideas for you</span>
                    <Badge variant="outline" className="text-[10px] px-1.5 py-0 h-4 bg-accent/10 text-accent border-accent/30">
                      <Sparkles className="w-2.5 h-2.5 mr-1" />
                      Personalized
                    </Badge>
                  </div>
                  <Button variant="ghost" size="sm" className="h-6 px-2 text-xs text-muted-foreground hover:text-foreground">
                    <RefreshCw className="w-3 h-3 mr-1" />
                    Shuffle
                  </Button>
                </div>
                <div className="flex gap-2 overflow-x-auto py-1 scrollbar-hide">
                  {topicIdeas.map((topic, index) => (
                    <motion.button
                      key={topic.id}
                      onClick={() => handleTopicSelect(index)}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      className={`px-3 py-2 rounded-full text-sm font-medium transition-all flex items-center gap-1.5 whitespace-nowrap ${
                        selectedTopicIndex === index
                          ? "bg-accent text-accent-foreground shadow-lg ring-2 ring-accent/30"
                          : "bg-secondary/70 text-foreground hover:bg-secondary border border-border hover:border-accent/50"
                      }`}
                    >
                      <span>{topic.emoji}</span>
                      <span className="hidden sm:inline">{topic.label}</span>
                    </motion.button>
                  ))}
                </div>
              </div>

              {/* Prompt Input (matching Create page) */}
              <div className="relative">
                <Textarea
                  value={displayText}
                  readOnly
                  placeholder="Describe your content idea..."
                  className="min-h-[100px] resize-none text-base bg-muted/30 leading-relaxed pr-10"
                />
                <AnimatePresence>
                  {displayText.length > 0 && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.8 }}
                      className="absolute top-3 right-3 p-1.5 rounded-full bg-muted/80 text-muted-foreground"
                    >
                      <X className="w-4 h-4" />
                    </motion.div>
                  )}
                </AnimatePresence>
                <div className="absolute bottom-2 right-2 flex items-center gap-1.5">
                  <div className="w-1.5 h-1.5 rounded-full bg-success animate-pulse" />
                  <span className="text-[10px] text-muted-foreground">AI Ready</span>
                </div>
                {phase === "typing" && (
                  <span className="absolute bottom-2 left-3 inline-block w-0.5 h-5 bg-primary animate-pulse" />
                )}
              </div>
            </CardContent>
          </Card>

          {/* Content Type Card (matching Create page) */}
          <Card className="border border-border shadow-sm">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base font-semibold text-foreground">Content Type</CardTitle>
                <Badge variant="secondary" className="text-[10px]">
                  <Wand2 className="w-3 h-3 mr-1" />
                  5/5 AI Reels
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex gap-2">
                {contentTypes.map((type) => (
                  <motion.button
                    key={type.id}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className={`relative flex-1 px-4 py-3 rounded-lg border transition-all flex items-center justify-center gap-2 ${
                      selectedType === type.id
                        ? "border-primary bg-primary/10"
                        : "border-border bg-muted/30 hover:border-primary/50 hover:bg-muted/50"
                    }`}
                  >
                    {type.premium && (
                      <div className="absolute -top-2 -right-2 z-10">
                        <Badge 
                          variant="secondary" 
                          className="text-[9px] px-1.5 py-0 bg-gradient-to-r from-accent to-primary text-primary-foreground border-0"
                        >
                          PRO
                        </Badge>
                      </div>
                    )}
                    <div className={`w-8 h-8 rounded-md ${type.color} flex items-center justify-center`}>
                      <type.icon className="w-4 h-4 text-primary-foreground" />
                    </div>
                    <span className="text-sm font-medium text-foreground hidden sm:inline">{type.label}</span>
                  </motion.button>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Visual Source Card (matching Create page) */}
          <Card className="border border-border shadow-sm">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base font-semibold text-foreground">Visual Source</CardTitle>
                <span className="text-[10px] text-muted-foreground">How should we create your visuals?</span>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-3 gap-2">
                {visualSources.map((source) => (
                  <motion.button
                    key={source.id}
                    onClick={() => setSelectedSource(source.id)}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className={`p-3 rounded-lg border transition-all ${
                      selectedSource === source.id
                        ? "border-primary bg-primary/10"
                        : "border-border bg-muted/30 hover:border-primary/50"
                    }`}
                  >
                    <div className="flex flex-col items-center gap-1.5">
                      <div className={`w-8 h-8 rounded-md flex items-center justify-center ${
                        selectedSource === source.id 
                          ? source.id === "ai" ? "bg-gradient-to-r from-purple-500 to-pink-500" : "bg-primary"
                          : "bg-muted"
                      }`}>
                        <source.icon className={`w-4 h-4 ${selectedSource === source.id ? "text-white" : "text-muted-foreground"}`} />
                      </div>
                      <span className="text-xs font-medium text-foreground text-center leading-tight">{source.label}</span>
                      {selectedSource === source.id && <Check className="w-3.5 h-3.5 text-primary" />}
                    </div>
                  </motion.button>
                ))}
              </div>
              
              {/* Visual Source Helper Text */}
              {selectedSource === "ai" && (
                <div className="mt-3 p-2.5 rounded-lg bg-primary/5 border border-primary/20">
                  <p className="text-xs text-muted-foreground">
                    <span className="font-medium text-primary">✨ AI Originals:</span> Brand-new images generated using system templates
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Generation / Output Area */}
          <AnimatePresence mode="wait">
            {phase === "generating" && (
              <motion.div
                key="generating"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
              >
                <Card className="border-primary/30 bg-primary/5">
                  <CardContent className="pt-4">
                    <div className="flex items-center gap-3 mb-4">
                      <Loader2 className="w-5 h-5 text-primary animate-spin" />
                      <span className="text-sm font-medium text-primary">AI is working...</span>
                    </div>
                    <div className="space-y-2">
                      {generatingSteps.map((step, index) => (
                        <motion.div
                          key={index}
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ 
                            opacity: generatingStep >= index ? 1 : 0.3,
                            x: generatingStep >= index ? 0 : -10
                          }}
                          className="flex items-center gap-2 text-sm"
                        >
                          {generatingStep > index ? (
                            <Check className="w-4 h-4 text-success" />
                          ) : generatingStep === index ? (
                            <div className="w-4 h-4 rounded-full border-2 border-primary border-t-transparent animate-spin" />
                          ) : (
                            <div className="w-4 h-4 rounded-full border border-muted-foreground/30" />
                          )}
                          <span className={generatingStep >= index ? "text-foreground" : "text-muted-foreground"}>
                            {step}
                          </span>
                        </motion.div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            )}

            {(phase === "streaming" || phase === "done") && (
              <motion.div
                key="streaming"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-4"
              >
                {/* Generated Content Card */}
                <Card className={`transition-colors ${phase === "done" ? "border-success" : "border-primary/50"}`}>
                  <CardContent className="pt-4 max-h-64 overflow-y-auto">
                    {/* Header with Score */}
                    <div className="flex items-start justify-between mb-3">
                      {showScore ? (
                        <motion.div initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
                          <Badge className="bg-success/10 text-success border-success/30">
                            <TrendingUp className="w-3 h-3 mr-1" />
                            Impact Score: {content.score}/100
                          </Badge>
                        </motion.div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <div className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                          <span className="text-xs text-primary font-medium">Writing...</span>
                        </div>
                      )}
                      {phase === "done" && (
                        <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }}>
                          <Check className="w-5 h-5 text-success" />
                        </motion.div>
                      )}
                    </div>
                    
                    {/* Hook */}
                    {streamedHook && (
                      <p className="font-bold text-foreground text-lg mb-3">
                        {streamedHook}
                        {!streamedCaption && phase === "streaming" && (
                          <span className="inline-block w-0.5 h-5 bg-primary ml-1 animate-pulse" />
                        )}
                      </p>
                    )}
                    
                    {/* Caption */}
                    {streamedCaption && (
                      <div className="text-sm text-muted-foreground mb-3 whitespace-pre-line">
                        {streamedCaption}
                        {streamedHashtags.length === 0 && phase === "streaming" && (
                          <span className="inline-block w-0.5 h-4 bg-primary ml-1 animate-pulse" />
                        )}
                      </div>
                    )}
                    
                    {/* Hashtags */}
                    {streamedHashtags.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mb-4">
                        {streamedHashtags.map((tag, i) => (
                          <motion.span 
                            key={i} 
                            initial={{ opacity: 0, scale: 0.8 }}
                            animate={{ opacity: 1, scale: 1 }}
                            className="text-xs text-primary bg-primary/10 px-2 py-0.5 rounded-full"
                          >
                            {tag}
                          </motion.span>
                        ))}
                      </div>
                    )}

                    {/* Footer - Only show when done */}
                    {phase === "done" && (
                      <motion.div 
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="flex items-center justify-between pt-4 border-t border-border/50"
                      >
                        <div className="flex items-center gap-3">
                          <span className="text-xs text-muted-foreground font-medium">Post to:</span>
                          <div className="flex gap-1.5">
                            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-accent to-primary flex items-center justify-center">
                              <Instagram className="w-3.5 h-3.5 text-primary-foreground" />
                            </div>
                            <div className="w-7 h-7 rounded-lg bg-primary flex items-center justify-center">
                              <Facebook className="w-3.5 h-3.5 text-primary-foreground" />
                            </div>
                            <div className="w-7 h-7 rounded-lg bg-foreground/90 flex items-center justify-center">
                              <Video className="w-3.5 h-3.5 text-background" />
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 text-xs text-primary font-medium bg-primary/10 px-3 py-1.5 rounded-full">
                          <Clock className="w-3 h-3" />
                          <span>Today 7PM</span>
                        </div>
                      </motion.div>
                    )}
                  </CardContent>
                </Card>

                {/* Success Message */}
                {phase === "done" && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex items-center justify-center gap-2 text-success bg-success/10 py-3 rounded-xl border border-success/20"
                  >
                    <motion.div
                      animate={{ rotate: [0, 15, -15, 0] }}
                      transition={{ duration: 0.5, delay: 0.2 }}
                    >
                      <Sparkles className="w-5 h-5" />
                    </motion.div>
                    <span className="text-sm font-semibold">Content ready in 8 seconds!</span>
                  </motion.div>
                )}
              </motion.div>
            )}

            {(phase === "typing" || phase === "selecting") && (
              <motion.div
                key="waiting"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                <Card className="border-dashed">
                  <CardContent className="h-40 flex items-center justify-center">
                    <div className="text-center">
                      <motion.div
                        animate={{ scale: [1, 1.1, 1], opacity: [0.5, 0.8, 0.5] }}
                        transition={{ duration: 2, repeat: Infinity }}
                      >
                        <Sparkles className="w-10 h-10 text-muted-foreground/40 mx-auto mb-3" />
                      </motion.div>
                      <p className="text-sm text-muted-foreground font-medium">
                        {phase === "typing" ? "AI is listening..." : "Selecting content type..."}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
      
      {/* CTA Button below demo */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
        className="flex justify-center mt-8"
      >
        <Button 
          asChild 
          size="lg" 
          className="bg-gradient-primary hover:opacity-90 text-primary-foreground font-semibold px-8 py-6 text-lg rounded-xl shadow-lg hover:shadow-xl transition-all group"
        >
          <Link to="/signup?prompt=Market%20update%20for%20first-time%20buyers">
            Try it yourself
            <ArrowRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" />
          </Link>
        </Button>
      </motion.div>
    </div>
  );
}
