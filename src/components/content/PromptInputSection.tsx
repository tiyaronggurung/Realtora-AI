import { motion, AnimatePresence } from "framer-motion";
import {
  Sparkles,
  Check,
  Image,
  Video,
  X,
  Images,
  FolderOpen,
  Wand2,
  Lock,
  RefreshCw,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { SmartQuickActions } from "./SmartQuickActions";
import { BrandColorsPreview } from "./BrandColorsPreview";
import { useBrain } from "@/hooks/use-brain";
import { supabase } from "@/integrations/supabase/client";

// Content type options
const contentTypes = [
  { id: "image", label: "Image", mobileLabel: "Image", icon: Image, color: "bg-primary" },
  { id: "ai-reel", label: "AI Reel", mobileLabel: "Reel", icon: Wand2, color: "bg-gradient-to-r from-purple-500 to-pink-500", premium: true },
  { id: "carousel", label: "Carousel", mobileLabel: "Carousel", icon: Images, color: "bg-success" },
];

// Image style options for AI generation
const imageStyles = [
  { id: "luxury", label: "Luxury", emoji: "✨", description: "Elegant, high-end, sophisticated" },
  { id: "modern", label: "Modern", emoji: "🏢", description: "Clean lines, minimalist, contemporary" },
  { id: "cozy", label: "Cozy", emoji: "🏡", description: "Warm, inviting, homey feel" },
  { id: "professional", label: "Professional", emoji: "📸", description: "Polished, trustworthy, classic" },
  { id: "vibrant", label: "Vibrant", emoji: "🌈", description: "Bold colors, energetic, eye-catching" },
];

interface SelectedMediaItem {
  id: string;
  file_name: string;
  file_path: string;
  file_type: string;
  mime_type: string;
}

interface PromptInputSectionProps {
  prompt: string;
  setPrompt: (value: string) => void;
  placeholderText: string;
  selectedContentType: string;
  setSelectedContentType: (value: string) => void;
  mediaSource: string;
  setMediaSource: (value: string) => void;
  selectedMedia: SelectedMediaItem[];
  setSelectedMedia: (items: SelectedMediaItem[]) => void;
  lastSelection: SelectedMediaItem[];
  selectedImageStyle: string;
  setSelectedImageStyle: (value: string) => void;
  isProOrHigher: boolean;
  aiReelsUsage: { remaining: number; limit: number; tier: string } | null;
  brandColors: any;
  onOpenMediaSelector: () => void;
  onOpenAIReelSelector: () => void;
  onGenerate: () => void;
  isGenerateDisabled: boolean;
}

export function PromptInputSection({
  prompt,
  setPrompt,
  placeholderText,
  selectedContentType,
  setSelectedContentType,
  mediaSource,
  setMediaSource,
  selectedMedia,
  setSelectedMedia,
  lastSelection,
  selectedImageStyle,
  setSelectedImageStyle,
  isProOrHigher,
  aiReelsUsage,
  brandColors,
  onOpenMediaSelector,
  onOpenAIReelSelector,
  onGenerate,
  isGenerateDisabled,
}: PromptInputSectionProps) {
  const { recordEvent } = useBrain();

  const getPublicUrl = (filePath: string) => {
    const { data } = supabase.storage.from("user-media").getPublicUrl(filePath);
    return data.publicUrl;
  };

  const removeSelectedMedia = (id: string) => {
    setSelectedMedia(selectedMedia.filter(m => m.id !== id));
  };

  const useLastSelection = () => {
    if (lastSelection.length > 0) {
      setSelectedMedia(lastSelection);
      setMediaSource("library");
      // Auto-detect content type based on selection
      if (lastSelection.length > 1) {
        setSelectedContentType("carousel");
      } else if (lastSelection.length === 1 && lastSelection[0].file_type === "video") {
        setSelectedContentType("video");
      }
      toast.success("Previous selection restored");
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }} 
      animate={{ opacity: 1, y: 0 }}
      className="space-y-4"
    >
      {/* Main Prompt Card */}
      <Card className="border border-border shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-semibold text-foreground">
            What would you like to post about?
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Smart Quick Actions */}
          <SmartQuickActions 
            onSelectPrompt={(selectedPrompt) => {
              setPrompt(selectedPrompt);
              recordEvent('GENERATED', { event_subtype: 'smart_topic_selected' });
            }}
            selectedPrompt={prompt}
            maxVisible={6}
          />

          {/* Prompt Input */}
          <div className="relative">
            <Textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder={placeholderText || "Describe your content idea..."}
              className="min-h-[100px] sm:min-h-[140px] h-[100px] sm:h-[140px] resize-none text-[13px] sm:text-base bg-muted/30 leading-relaxed pr-10"
              rows={5}
            />
            {/* Clear prompt button */}
            <AnimatePresence>
              {prompt.length > 0 && (
                <motion.button
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                  onClick={() => setPrompt("")}
                  className="absolute top-3 right-3 p-1.5 rounded-full bg-muted/80 hover:bg-muted text-muted-foreground hover:text-foreground transition-colors duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
                  type="button"
                  aria-label="Clear prompt"
                >
                  <X className="w-4 h-4" />
                </motion.button>
              )}
            </AnimatePresence>
            <div className="absolute bottom-2 right-2 flex items-center gap-1.5">
              <div className="w-1.5 h-1.5 rounded-full bg-success animate-pulse" />
              <span className="text-[10px] text-muted-foreground">AI Ready</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Content Type Card */}
      <Card className="border border-border shadow-sm">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base font-semibold text-foreground">Content Type</CardTitle>
            <div className="flex items-center gap-2">
              {aiReelsUsage && isProOrHigher && (
                <Badge variant="secondary" className="text-[10px]">
                  <Wand2 className="w-3 h-3 mr-1" />
                  {aiReelsUsage.tier === 'agency' ? '∞' : `${aiReelsUsage.remaining}/${aiReelsUsage.limit}`} AI Reels
                </Badge>
              )}
              <BrandColorsPreview colors={brandColors} size="sm" />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex gap-2">
            {contentTypes.map((type) => {
              const isPremiumLocked = type.premium && !isProOrHigher;
              const isAIReel = type.id === "ai-reel";
              const hasReelsRemaining = aiReelsUsage ? aiReelsUsage.remaining > 0 || aiReelsUsage.tier === 'agency' : false;
              const isDisabled = isAIReel && isProOrHigher && !hasReelsRemaining;
              
              return (
                <motion.button
                  key={type.id}
                  onClick={() => {
                    if (isPremiumLocked) {
                      toast.info("Upgrade to Pro to unlock AI Reels", { icon: "✨" });
                      return;
                    }
                    if (isDisabled) {
                      toast.info("Weekly AI Reel limit reached. Resets Sunday.", { icon: "⏳" });
                      return;
                    }
                    setSelectedContentType(type.id);
                    if (isAIReel) {
                      onOpenAIReelSelector();
                    }
                    recordEvent('GENERATED', { format: type.id, event_subtype: 'format_selected' });
                  }}
                  whileHover={{ scale: isPremiumLocked || isDisabled ? 1 : 1.02 }}
                  whileTap={{ scale: isPremiumLocked || isDisabled ? 1 : 0.98 }}
                  className={`relative flex-1 px-2 sm:px-4 py-2.5 sm:py-3 rounded-lg border transition-all flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 min-w-0 ${
                    selectedContentType === type.id
                      ? "border-primary bg-primary/10"
                      : isPremiumLocked
                      ? "border-border bg-muted/50 opacity-70"
                      : isDisabled
                      ? "border-border bg-muted/30 opacity-50"
                      : "border-border bg-muted/30 hover:border-primary/50 hover:bg-muted/50"
                  }`}
                >
                  {type.premium && (
                    <div className="absolute -top-2 -right-2 z-10">
                      <Badge 
                        variant="secondary" 
                        className={`text-[9px] px-1.5 py-0 ${
                          isPremiumLocked 
                            ? "bg-muted text-muted-foreground" 
                            : "bg-gradient-to-r from-purple-500 to-pink-500 text-white border-0"
                        }`}
                      >
                        {isPremiumLocked ? <Lock className="w-2.5 h-2.5" /> : "PRO"}
                      </Badge>
                    </div>
                  )}
                  <div className={`w-6 h-6 sm:w-8 sm:h-8 rounded-md ${type.color} flex items-center justify-center shrink-0 ${isPremiumLocked ? "opacity-50" : ""}`}>
                    <type.icon className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-white" />
                  </div>
                  <span className={`text-[11px] sm:text-sm font-medium truncate ${isPremiumLocked ? "text-muted-foreground" : "text-foreground"}`}>
                    <span className="sm:hidden">{type.mobileLabel}</span>
                    <span className="hidden sm:inline">{type.label}</span>
                  </span>
                </motion.button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* AI Reel Source Card */}
      {selectedContentType === "ai-reel" && isProOrHigher && (
        <Card className="border border-border shadow-sm">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base font-semibold text-foreground flex items-center gap-2">
                <Wand2 className="w-4 h-4 text-primary" />
                Source Image
              </CardTitle>
              {aiReelsUsage && (
                <Badge variant="outline" className="text-xs">
                  {aiReelsUsage.tier === 'pro' 
                    ? `${aiReelsUsage.remaining} of ${aiReelsUsage.limit} Pro reels left this week` 
                    : aiReelsUsage.tier === 'agency' 
                    ? 'Unlimited Agency reels' 
                    : `${aiReelsUsage.remaining} reels left`}
                </Badge>
              )}
            </div>
          </CardHeader>
          <CardContent>
            {selectedMedia.length === 0 ? (
              <Button
                variant="outline"
                onClick={onOpenMediaSelector}
                className="w-full border-dashed border-2 h-24"
              >
                <div className="flex flex-col items-center gap-2">
                  <FolderOpen className="w-6 h-6 text-muted-foreground" />
                  <span>Select Source Image</span>
                </div>
              </Button>
            ) : (
              <div className="space-y-3">
                <div className="relative aspect-video rounded-lg overflow-hidden bg-muted">
                  <img 
                    src={getPublicUrl(selectedMedia[0].file_path)}
                    alt="Source"
                    className="w-full h-full object-cover"
                  />
                  <Button
                    variant="ghost"
                    size="icon"
                    className="absolute top-2 right-2 bg-background/80 hover:bg-background"
                    onClick={() => setSelectedMedia([])}
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={onOpenMediaSelector}
                  className="w-full"
                >
                  <RefreshCw className="w-4 h-4 mr-2" />
                  Change Image
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Visual Source Card */}
      {(selectedContentType === "image" || selectedContentType === "carousel") && (
        <Card className="border border-border shadow-sm">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base font-semibold text-foreground">Visual Source</CardTitle>
              <span className="text-[10px] text-muted-foreground">How should we create your visuals?</span>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-3 gap-2">
              {/* Create New Visuals Option */}
              <motion.button
                onClick={() => {
                  setMediaSource("ai");
                  setSelectedMedia([]);
                  recordEvent('GENERATED', { media_source: 'ai', event_subtype: 'media_source_selected' });
                }}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className={`p-3 rounded-lg border transition-all ${
                  mediaSource === "ai"
                    ? "border-primary bg-primary/10"
                    : "border-border bg-muted/30 hover:border-primary/50"
                }`}
              >
                <div className="flex flex-col items-center gap-1.5">
                  <div className={`w-8 h-8 rounded-md flex items-center justify-center ${
                    mediaSource === "ai" ? "bg-gradient-to-r from-purple-500 to-pink-500" : "bg-muted"
                  }`}>
                    <Wand2 className={`w-4 h-4 ${mediaSource === "ai" ? "text-white" : "text-muted-foreground"}`} />
                  </div>
                  <span className="text-xs font-medium text-foreground text-center leading-tight">Create New Visuals</span>
                  {mediaSource === "ai" && <Check className="w-3.5 h-3.5 text-primary" />}
                </div>
              </motion.button>

              {/* Style My Content Option */}
              <motion.button
                onClick={() => {
                  setMediaSource("ai-select");
                  recordEvent('GENERATED', { media_source: 'ai-select', event_subtype: 'media_source_selected' });
                }}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className={`p-3 rounded-lg border transition-all ${
                  mediaSource === "ai-select"
                    ? "border-primary bg-primary/10"
                    : "border-border bg-muted/30 hover:border-primary/50"
                }`}
              >
                <div className="flex flex-col items-center gap-1.5">
                  <div className={`w-8 h-8 rounded-md flex items-center justify-center ${
                    mediaSource === "ai-select" ? "bg-primary" : "bg-muted"
                  }`}>
                    <Sparkles className={`w-4 h-4 ${mediaSource === "ai-select" ? "text-primary-foreground" : "text-muted-foreground"}`} />
                  </div>
                  <span className="text-xs font-medium text-foreground text-center leading-tight">Style My Content</span>
                  {mediaSource === "ai-select" && <Check className="w-3.5 h-3.5 text-primary" />}
                </div>
              </motion.button>

              {/* Choose My Media Option */}
              <motion.button
                onClick={() => {
                  setMediaSource("library");
                  onOpenMediaSelector();
                  recordEvent('GENERATED', { media_source: 'library', event_subtype: 'media_source_selected' });
                }}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className={`p-3 rounded-lg border transition-all ${
                  mediaSource === "library"
                    ? "border-primary bg-primary/10"
                    : "border-border bg-muted/30 hover:border-primary/50"
                }`}
              >
                <div className="flex flex-col items-center gap-1.5">
                  <div className={`w-8 h-8 rounded-md flex items-center justify-center ${
                    mediaSource === "library" ? "bg-primary" : "bg-muted"
                  }`}>
                    <FolderOpen className={`w-4 h-4 ${mediaSource === "library" ? "text-primary-foreground" : "text-muted-foreground"}`} />
                  </div>
                  <span className="text-xs font-medium text-foreground text-center leading-tight">Choose My Media</span>
                  {mediaSource === "library" && <Check className="w-3.5 h-3.5 text-primary" />}
                </div>
              </motion.button>
            </div>

            {/* Visual Source Helper Text */}
            {mediaSource === "ai" && (
              <div className="p-2.5 rounded-lg bg-primary/5 border border-primary/20">
                <p className="text-xs text-muted-foreground">
                  <span className="font-medium text-primary">✨ AI Originals:</span> Brand-new images generated using system templates
                </p>
              </div>
            )}
            
            {mediaSource === "ai-select" && (
              <div className="p-2.5 rounded-lg bg-accent/5 border border-accent/20">
                <div className="flex items-center justify-between">
                  <p className="text-xs text-muted-foreground">
                    <span className="font-medium text-accent">🎨 Style My Media:</span> AI selects & styles photos from your library
                  </p>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={onOpenMediaSelector}
                    className="h-7 text-xs text-accent hover:text-accent"
                  >
                    <FolderOpen className="w-3 h-3 mr-1" />
                    Browse
                  </Button>
                </div>
              </div>
            )}
            
            {mediaSource === "library" && selectedMedia.length === 0 && (
              <div className="p-2.5 rounded-lg bg-muted/50 border border-border">
                <p className="text-xs text-muted-foreground">
                  <span className="font-medium text-foreground">📁 Your Selection:</span> Choose specific photos from your library (incl. Canva imports)
                </p>
              </div>
            )}

            {/* Selected Media Preview */}
            {selectedMedia.length > 0 && (
              <div className="p-3 rounded-lg bg-muted/50 border border-border">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs font-medium text-muted-foreground">
                    {selectedMedia.length} file{selectedMedia.length > 1 ? "s" : ""} selected
                  </p>
                  <Button variant="ghost" size="sm" onClick={onOpenMediaSelector} className="h-7 text-xs">
                    Change
                  </Button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {selectedMedia.map((media) => (
                    <div key={media.id} className="relative group rounded-lg overflow-hidden border border-border">
                      {media.file_type === "image" ? (
                        <img src={getPublicUrl(media.file_path)} alt={media.file_name} className="w-12 h-12 object-cover" />
                      ) : (
                        <div className="w-12 h-12 bg-muted flex items-center justify-center">
                          <Video className="w-4 h-4 text-muted-foreground" />
                        </div>
                      )}
                      <button
                        onClick={() => removeSelectedMedia(media.id)}
                        className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
                      >
                        <X className="w-3 h-3 text-white" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* AI Image Style */}
            {mediaSource === "ai" && (
              <div className="space-y-2">
                <p className="text-xs text-muted-foreground font-medium">Style</p>
                <div className="flex flex-wrap gap-2">
                  {imageStyles.map((style) => (
                    <motion.button
                      key={style.id}
                      onClick={() => setSelectedImageStyle(style.id)}
                      whileHover={{ scale: 1.03 }}
                      whileTap={{ scale: 0.97 }}
                      className={`px-3 py-1.5 rounded-md border transition-all flex items-center gap-1.5 ${
                        selectedImageStyle === style.id
                          ? "border-primary bg-primary/10"
                          : "border-border bg-muted/30 hover:border-primary/50"
                      }`}
                    >
                      <span className="text-sm">{style.emoji}</span>
                      <span className="text-xs font-medium text-foreground">{style.label}</span>
                    </motion.button>
                  ))}
                </div>
              </div>
            )}

            {/* Quick Last Selection */}
            {selectedMedia.length === 0 && lastSelection.length > 0 && (
              <button
                onClick={useLastSelection}
                className="w-full p-3 rounded-lg border border-dashed border-border hover:border-primary/50 hover:bg-primary/5 transition-all group"
              >
                <div className="flex items-center gap-3">
                  <div className="flex -space-x-2">
                    {lastSelection.slice(0, 3).map((media, idx) => (
                      <div key={media.id} className="w-8 h-8 rounded-md overflow-hidden border-2 border-background" style={{ zIndex: 3 - idx }}>
                        {media.file_type === "image" ? (
                          <img src={getPublicUrl(media.file_path)} alt={media.file_name} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full bg-muted flex items-center justify-center">
                            <Video className="w-3 h-3 text-muted-foreground" />
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                  <div className="flex-1 text-left">
                    <p className="text-sm font-medium text-foreground group-hover:text-primary transition-colors">Use Last Selection</p>
                    <p className="text-xs text-muted-foreground">{lastSelection.length} file{lastSelection.length > 1 ? "s" : ""}</p>
                  </div>
                  <RefreshCw className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors" />
                </div>
              </button>
            )}
          </CardContent>
        </Card>
      )}

      {/* Video Source Card */}
      {selectedContentType === "video" && (
        <Card className="border border-border shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold text-foreground">Video Source</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">Optional: Select from library</p>
              <Button variant="outline" size="sm" onClick={onOpenMediaSelector} className="gap-2">
                <FolderOpen className="w-4 h-4" />
                {selectedMedia.length > 0 ? "Change" : "Select"}
              </Button>
            </div>
            {selectedMedia.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-3">
                {selectedMedia.map((media) => (
                  <div key={media.id} className="relative group rounded-lg overflow-hidden border border-border">
                    <div className="w-16 h-16 bg-muted flex items-center justify-center">
                      <Video className="w-6 h-6 text-muted-foreground" />
                    </div>
                    <button
                      onClick={() => removeSelectedMedia(media.id)}
                      className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
                    >
                      <X className="w-4 h-4 text-white" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Generate Button */}
      <Button
        variant="hero"
        size="lg"
        onClick={onGenerate}
        disabled={isGenerateDisabled}
        className="w-full"
      >
        <Sparkles className="w-5 h-5 mr-2" />
        {selectedContentType === "ai-reel" 
          ? (selectedMedia.length === 0 
              ? "Select Image to Generate AI Reel" 
              : "Generate AI Reel (~1-2 min)")
          : selectedMedia.length > 0 && !prompt.trim() 
            ? "Generate Caption" 
            : `Generate ${contentTypes.find(t => t.id === selectedContentType)?.label || "Content"}`}
      </Button>
    </motion.div>
  );
}
