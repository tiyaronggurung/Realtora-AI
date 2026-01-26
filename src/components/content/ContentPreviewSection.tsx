import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Sparkles,
  Send,
  Check,
  Loader2,
  Calendar,
  Instagram,
  Youtube,
  Video,
  Clock,
  Eye,
  RefreshCw,
  Copy,
  Image,
  Film,
  Images,
  Bookmark,
  Lock,
  Download,
  Save,
  ChevronDown,
  X,
  ZoomIn,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { FeatureHintPopover } from "@/components/onboarding/FeatureHintPopover";
import { BrandColorsInline } from "./BrandColorsPreview";
import { ContentCarouselSlider, CarouselSlide } from "./ContentCarouselSlider";
import { PlatformCaptionPreview } from "./PlatformCaptionPreview";
import { AIDecisionDisplay } from "./AIDecisionDisplay";
import { GeneratedContent } from "@/contexts/ContentGenerationContext";
import { CreativeMode, SlideRole } from "@/types/creative-modes";
import Facebook from "lucide-react/dist/esm/icons/facebook";

// TikTok icon component
const TikTokIcon = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor">
    <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z"/>
  </svg>
);

const platforms = [
  { id: "instagram", name: "Instagram", icon: Instagram, color: "text-pink-500" },
  { id: "tiktok", name: "TikTok", icon: TikTokIcon, color: "text-foreground" },
  { id: "youtube", name: "YouTube", icon: Youtube, color: "text-red-500" },
  { id: "facebook", name: "Facebook", icon: Facebook, color: "text-blue-500" },
];

// Visual style definitions for filtering
const visualStyleFilters = [
  { id: "all", label: "All Styles", emoji: "✨" },
  { id: "bold-traditional", label: "Bold Traditional", emoji: "🏠" },
  { id: "feature-grid", label: "Feature Grid", emoji: "📊" },
  { id: "luxury-editorial", label: "Luxury Editorial", emoji: "👑" },
  { id: "warm-friendly", label: "Warm & Friendly", emoji: "☀️" },
  { id: "minimal-clean", label: "Minimal Clean", emoji: "✨" },
];

interface ContentPreviewSectionProps {
  generatedContent: GeneratedContent;
  editedCaption: string;
  setEditedCaption: (caption: string) => void;
  selectedPlatforms: string[];
  setSelectedPlatforms: (platforms: string[]) => void;
  connectedPlatforms: string[];
  selectedContentType: string;
  alternatives: GeneratedContent[];
  logoOverlayUrl: string | null;
  brandColors?: any;
  canUseMultiplePlatforms: boolean;
  hasFullAccess: boolean;
  isSaving: boolean;
  isSavingReelToLibrary: boolean;
  reelSavedToLibrary: boolean;
  onResetFlow: () => void;
  onPostNow: () => void;
  onSchedule: () => void;
  onSaveForLater: () => void;
  onSaveAIReelToLibrary: () => void;
  onSelectAlternative: (alt: GeneratedContent) => void;
  onOpenVideoGenerator: () => void;
  // Schedule options
  showScheduleOptions: boolean;
  setShowScheduleOptions: (show: boolean) => void;
  scheduleDate: string;
  setScheduleDate: (date: string) => void;
  scheduleTime: string;
  setScheduleTime: (time: string) => void;
  // AI Decision visibility
  detectedIntent?: string;
  intentConfidence?: number;
  creativeMode?: CreativeMode;
  // V2 Tracking callback
  onCaptionEdit?: () => void;
}

export function ContentPreviewSection({
  generatedContent,
  editedCaption,
  setEditedCaption,
  selectedPlatforms,
  setSelectedPlatforms,
  connectedPlatforms,
  selectedContentType,
  alternatives,
  logoOverlayUrl,
  brandColors,
  canUseMultiplePlatforms,
  hasFullAccess,
  isSaving,
  isSavingReelToLibrary,
  reelSavedToLibrary,
  onResetFlow,
  onPostNow,
  onSchedule,
  onSaveForLater,
  onSaveAIReelToLibrary,
  onSelectAlternative,
  onOpenVideoGenerator,
  showScheduleOptions,
  setShowScheduleOptions,
  scheduleDate,
  setScheduleDate,
  scheduleTime,
  setScheduleTime,
  detectedIntent,
  intentConfidence,
  creativeMode,
  onCaptionEdit,
}: ContentPreviewSectionProps) {
  const [showAlternatives, setShowAlternatives] = useState(false);
  const [selectedStyleFilter, setSelectedStyleFilter] = useState<string>("all");
  const [showFullscreenPreview, setShowFullscreenPreview] = useState(false);

  const copyCaption = () => {
    navigator.clipboard.writeText(editedCaption);
    toast.success("Caption copied!");
  };

  const togglePlatform = (platformId: string) => {
    if (selectedPlatforms.includes(platformId)) {
      setSelectedPlatforms(selectedPlatforms.filter((p) => p !== platformId));
    } else {
      // Check if user can use multiple platforms
      if (!canUseMultiplePlatforms && selectedPlatforms.length >= 1) {
        toast.error("Upgrade to Pro to post to multiple platforms at once");
        return;
      }
      setSelectedPlatforms([...selectedPlatforms, platformId]);
    }
  };

  // Extract slide roles for carousel
  const slideRoles: SlideRole[] | undefined = selectedContentType === "carousel" && generatedContent.carouselSlides
    ? ["hook", "context", "value", "proof", "cta"] as SlideRole[]
    : undefined;

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
      {/* AI Decision Display */}
      {(detectedIntent || creativeMode) && (
        <AIDecisionDisplay
          intent={detectedIntent}
          confidence={intentConfidence}
          creativeMode={creativeMode}
          slideRoles={slideRoles}
          className="mb-2"
        />
      )}

      {/* Success Banner */}
      <div className="flex items-center gap-2 sm:gap-3 p-3 sm:p-4 bg-success/10 rounded-xl border border-success/30">
        <Check className="w-4 h-4 sm:w-5 sm:h-5 text-success shrink-0" />
        <div className="flex-1 min-w-0">
          <p className="font-medium text-foreground text-sm sm:text-base truncate">Content ready to post</p>
          <p className="text-xs sm:text-sm text-muted-foreground line-clamp-1">
            AI recommended the best option. Review and post.
          </p>
        </div>
        <FeatureHintPopover hintId="impact_score" position="left" delay={1500}>
          <Badge className="bg-accent text-accent-foreground shrink-0 text-xs sm:text-sm px-1.5 sm:px-2.5">
            <Sparkles className="w-3 h-3 mr-0.5 sm:mr-1" />
            {generatedContent.impactScore}
          </Badge>
        </FeatureHintPopover>
      </div>

      {/* Preview Card */}
      <Card className="overflow-hidden">
        <CardHeader className="pb-2 sm:pb-3 px-3 sm:px-6">
          <div className="flex items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-1.5 sm:gap-2 text-sm sm:text-lg min-w-0">
              <Eye className="w-4 h-4 sm:w-5 sm:h-5 text-accent shrink-0" />
              <span className="truncate">Preview</span>
            </CardTitle>
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              {/* Brand Colors Badge - hidden on mobile */}
              <div className="hidden sm:flex items-center gap-1.5 px-2 py-1 rounded-lg bg-secondary/50 border border-border">
                <span className="text-xs text-muted-foreground">Brand:</span>
                <BrandColorsInline colors={brandColors} />
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={onResetFlow}
                className="text-muted-foreground hover:text-foreground h-7 sm:h-9 px-2 sm:px-3 text-xs sm:text-sm"
              >
                <RefreshCw className="w-3.5 h-3.5 sm:w-4 sm:h-4 sm:mr-1" />
                <span className="hidden sm:inline">Create New</span>
              </Button>
              <Badge variant="outline" className="bg-accent/10 text-accent border-accent/30 text-[10px] sm:text-xs px-1 sm:px-2">
                <Check className="w-2.5 h-2.5 sm:w-3 sm:h-3 mr-0.5 sm:mr-1" />
                <span className="hidden sm:inline">Recommended by AI</span>
                <span className="sm:hidden">AI Pick</span>
              </Badge>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-3 sm:space-y-4 px-3 sm:px-6 pb-4 sm:pb-6">
          <div className="grid md:grid-cols-2 gap-4 sm:gap-6">
            {/* Media Preview with Carousel */}
            <div className="relative w-full">
              {generatedContent.carouselSlides && generatedContent.carouselSlides.length > 1 ? (
                <ContentCarouselSlider
                  slides={generatedContent.carouselSlides as CarouselSlide[]}
                  aspectRatio="portrait"
                  className="w-full"
                />
              ) : (
                <div 
                  className="relative aspect-square sm:aspect-[4/5] bg-secondary rounded-xl overflow-hidden w-full cursor-pointer sm:cursor-default group"
                  onClick={() => {
                    // Only open fullscreen on mobile for images (not videos)
                    if (window.innerWidth < 640 && generatedContent.mediaUrl && generatedContent.contentType !== "ai-reel") {
                      setShowFullscreenPreview(true);
                    }
                  }}
                >
                  {generatedContent.mediaUrl ? (
                    generatedContent.contentType === "ai-reel" ? (
                      <video
                        src={generatedContent.mediaUrl}
                        controls
                        autoPlay
                        loop
                        muted
                        playsInline
                        className="w-full h-full object-contain sm:object-cover"
                      />
                    ) : (
                      <>
                        <img
                          src={generatedContent.mediaUrl}
                          alt="Content preview"
                          className="w-full h-full object-contain sm:object-cover"
                          onError={(e) => {
                            e.currentTarget.src = "/placeholder.svg";
                          }}
                        />
                        {/* Tap to zoom hint - mobile only */}
                        <div className="absolute inset-0 flex items-center justify-center bg-black/0 group-active:bg-black/10 transition-colors sm:hidden pointer-events-none">
                          <div className="opacity-0 group-active:opacity-100 transition-opacity">
                            <ZoomIn className="w-8 h-8 text-white drop-shadow-lg" />
                          </div>
                        </div>
                      </>
                    )
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-accent/20 to-primary/20">
                      {selectedContentType === "video" ? (
                        <Video className="w-12 h-12 sm:w-16 sm:h-16 text-muted-foreground/50" />
                      ) : selectedContentType === "carousel" ? (
                        <Images className="w-12 h-12 sm:w-16 sm:h-16 text-muted-foreground/50" />
                      ) : (
                        <Image className="w-12 h-12 sm:w-16 sm:h-16 text-muted-foreground/50" />
                      )}
                    </div>
                  )}
                  
                  {/* Action buttons for AI Reels */}
                  {generatedContent.contentType === "ai-reel" && generatedContent.mediaUrl && (
                    <div className="absolute bottom-2 right-2 sm:bottom-3 sm:right-3 z-20 flex gap-1.5 sm:gap-2">
                      {/* Save to Media Library button */}
                      <motion.button
                        onClick={(e) => {
                          e.stopPropagation();
                          onSaveAIReelToLibrary();
                        }}
                        disabled={isSavingReelToLibrary || reelSavedToLibrary}
                        className="bg-background/90 backdrop-blur-sm text-foreground rounded-full p-2 sm:p-2.5 shadow-lg hover:bg-background transition-colors disabled:opacity-50"
                        whileHover={{ scale: reelSavedToLibrary ? 1 : 1.1 }}
                        whileTap={{ scale: reelSavedToLibrary ? 1 : 0.95 }}
                      >
                        {isSavingReelToLibrary ? (
                          <Loader2 className="w-4 h-4 sm:w-5 sm:h-5 animate-spin" />
                        ) : reelSavedToLibrary ? (
                          <Check className="w-4 h-4 sm:w-5 sm:h-5 text-success" />
                        ) : (
                          <Save className="w-4 h-4 sm:w-5 sm:h-5" />
                        )}
                      </motion.button>
                      
                      {/* Download button */}
                      <motion.a
                        href={generatedContent.mediaUrl}
                        download={`ai-reel-${Date.now()}.mp4`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="bg-background/90 backdrop-blur-sm text-foreground rounded-full p-2 sm:p-2.5 shadow-lg hover:bg-background transition-colors"
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={(e) => {
                          e.stopPropagation();
                          toast.success("Downloading AI Reel...");
                        }}
                      >
                        <Download className="w-4 h-4 sm:w-5 sm:h-5" />
                      </motion.a>
                    </div>
                  )}
                </div>
              )}
              
              {/* Logo overlay */}
              {logoOverlayUrl && (
                <div className="absolute top-3 right-3 z-20">
                  <div className="h-10 max-w-24 rounded-md shadow-lg overflow-hidden flex items-center justify-center p-1 drop-shadow-lg">
                    <img
                      src={logoOverlayUrl}
                      alt="Logo"
                      className="h-full w-auto object-contain"
                    />
                  </div>
                </div>
              )}
              
              {/* Style & Source Badges */}
              <div className="absolute top-3 left-3 flex flex-col gap-1 z-10">
                {generatedContent.styleName && (
                  <Badge className="bg-background/80 backdrop-blur-sm text-foreground border border-border/50 text-xs">
                    {visualStyleFilters.find(s => s.id === generatedContent.styleId)?.emoji || "✨"} {generatedContent.styleName}
                  </Badge>
                )}
                {generatedContent.mediaSource === "ai-generated" && (
                  <Badge className="bg-primary/90 text-primary-foreground border-0 text-xs">
                    <Sparkles className="w-3 h-3 mr-1" />
                    AI Generated
                  </Badge>
                )}
              </div>
            </div>

            {/* Caption Preview */}
            <div className="space-y-3 sm:space-y-4 w-full min-w-0">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-medium text-foreground">Caption</p>
                  <Button variant="ghost" size="sm" onClick={copyCaption} className="h-7 text-xs px-2 shrink-0">
                    <Copy className="w-3 h-3 mr-1" />
                    Copy
                  </Button>
                </div>
                <Textarea
                  value={editedCaption}
                  onChange={(e) => {
                    setEditedCaption(e.target.value);
                    // V2 Tracking: Notify parent of caption edit
                    onCaptionEdit?.();
                  }}
                  className="min-h-[120px] sm:min-h-[160px] text-sm"
                  placeholder="Edit your caption..."
                />
                
                {/* Platform-Specific Preview */}
                {selectedPlatforms.length > 0 && (
                  <PlatformCaptionPreview
                    caption={editedCaption}
                    selectedPlatforms={selectedPlatforms}
                  />
                )}
              </div>

              {/* Platform Selection */}
              <div className="space-y-2 w-full">
                <p className="text-sm font-medium text-foreground">Platforms</p>
                <div className="grid grid-cols-2 gap-2 w-full">
                  {platforms.map((platform) => {
                    const isSelected = selectedPlatforms.includes(platform.id);
                    const isConnected = connectedPlatforms.includes(platform.id);
                    const Icon = platform.icon;
                    
                    // Determine if this platform would exceed the single platform limit
                    const wouldExceedLimit = !canUseMultiplePlatforms && selectedPlatforms.length >= 1 && !isSelected;

                    return (
                      <button
                        key={platform.id}
                        onClick={() => togglePlatform(platform.id)}
                        disabled={!isConnected}
                        className={`
                          w-full flex items-center justify-center gap-1.5 px-2 py-2.5 rounded-lg border transition-all text-sm min-h-[44px] active:scale-[0.98]
                          ${isSelected
                            ? "border-accent bg-accent/10 text-accent"
                            : isConnected
                            ? "border-border bg-card hover:border-accent/50 active:bg-accent/5"
                            : "border-border bg-muted/30 text-muted-foreground cursor-not-allowed opacity-60"
                          }
                          ${wouldExceedLimit && isConnected ? "opacity-50" : ""}
                        `}
                      >
                        <Icon className={`w-4 h-4 shrink-0 ${isConnected ? platform.color : ""}`} />
                        <span className="text-xs sm:text-sm font-medium truncate">{platform.name}</span>
                        {isSelected && <Check className="w-3.5 h-3.5 shrink-0" />}
                        {!isConnected && (
                          <Badge variant="outline" className="text-[9px] py-0 h-4 px-1 hidden sm:inline-flex">
                            N/A
                          </Badge>
                        )}
                        {wouldExceedLimit && isConnected && (
                          <Lock className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
                {!canUseMultiplePlatforms && (
                  <p className="text-xs text-muted-foreground flex items-center gap-1.5 pt-1">
                    <Lock className="w-3.5 h-3.5 shrink-0" />
                    <span>Upgrade to Pro for multi-platform</span>
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Alternatives Section */}
          {alternatives.length > 0 && (
            <div className="space-y-2 sm:space-y-3 pt-3 sm:pt-4 border-t border-border">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                  <p className="text-xs sm:text-sm font-medium text-foreground truncate">
                    {showAlternatives ? "Choose another" : "View alternatives"}
                  </p>
                  <Badge variant="secondary" className="text-[10px] sm:text-xs shrink-0 px-1.5 sm:px-2">
                    {alternatives.length + 1}
                  </Badge>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowAlternatives(!showAlternatives)}
                  className="text-accent hover:text-accent/80 h-7 sm:h-9 text-xs sm:text-sm px-2 shrink-0"
                >
                  <span className="hidden sm:inline">{showAlternatives ? "Show less" : "Show all"}</span>
                  <span className="sm:hidden">{showAlternatives ? "Less" : "All"}</span>
                  <ChevronDown className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ml-0.5 sm:ml-1 transition-transform ${showAlternatives ? "rotate-180" : ""}`} />
                </Button>
              </div>
              
              {/* Style filter tabs - only show when alternatives are expanded */}
              {showAlternatives && (
                <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide -mx-1 px-1">
                  {visualStyleFilters.map((style) => (
                    <button
                      key={style.id}
                      onClick={() => setSelectedStyleFilter(style.id)}
                      className={`
                        flex items-center gap-1.5 px-3 py-2 sm:py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all min-h-[36px] sm:min-h-0 active:scale-95
                        ${selectedStyleFilter === style.id
                          ? "bg-accent text-accent-foreground"
                          : "bg-secondary/50 text-muted-foreground hover:bg-secondary hover:text-foreground active:bg-secondary"
                        }
                      `}
                    >
                      <span>{style.emoji}</span>
                      <span>{style.label}</span>
                    </button>
                  ))}
                </div>
              )}
              
              {/* Horizontal scroll preview of alternatives - always visible */}
              <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide -mx-1 px-1">
                {/* Current selection thumbnail */}
                <div className="relative flex-shrink-0">
                  <div className="w-20 h-20 sm:w-16 sm:h-16 rounded-xl overflow-hidden border-2 border-accent shadow-md relative">
                    {generatedContent.mediaUrl ? (
                      <>
                        <img
                          src={generatedContent.mediaUrl}
                          alt="Current selection"
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            e.currentTarget.src = "/placeholder.svg";
                          }}
                        />
                        {/* Mini logo overlay */}
                        {logoOverlayUrl && (
                          <div className="absolute top-0.5 right-0.5 z-20">
                            <div className="h-4 sm:h-3 max-w-8 sm:max-w-6 rounded-sm overflow-hidden flex items-center justify-center drop-shadow-md">
                              <img
                                src={logoOverlayUrl}
                                alt="Logo"
                                className="h-full w-auto object-contain"
                              />
                            </div>
                          </div>
                        )}
                      </>
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-accent/20 to-primary/20 flex items-center justify-center">
                        <Image className="w-6 h-6 sm:w-5 sm:h-5 text-muted-foreground/50" />
                      </div>
                    )}
                  </div>
                  <div className="absolute -bottom-1.5 -right-1.5">
                    <div className="w-6 h-6 sm:w-5 sm:h-5 rounded-full bg-accent flex items-center justify-center shadow-md">
                      <Check className="w-3.5 h-3.5 sm:w-3 sm:h-3 text-accent-foreground" />
                    </div>
                  </div>
                </div>
                {/* Alternative thumbnails */}
                {alternatives.map((alt, index) => (
                  <button
                    key={index}
                    onClick={() => onSelectAlternative(alt)}
                    className="relative flex-shrink-0 group active:scale-95 transition-transform"
                  >
                    <div className="w-20 h-20 sm:w-16 sm:h-16 rounded-xl overflow-hidden border-2 border-border hover:border-accent active:border-accent transition-colors relative">
                      {alt.mediaUrl ? (
                        <>
                          <img
                            src={alt.mediaUrl}
                            alt={`Option ${index + 2}`}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                            onError={(e) => {
                              e.currentTarget.src = "/placeholder.svg";
                            }}
                          />
                          {/* Mini logo overlay */}
                          {logoOverlayUrl && (
                            <div className="absolute top-0.5 right-0.5 z-20">
                              <div className="h-4 sm:h-3 max-w-8 sm:max-w-6 bg-white/90 rounded-sm overflow-hidden flex items-center justify-center">
                                <img
                                  src={logoOverlayUrl}
                                  alt="Logo"
                                  className="h-full w-auto object-contain"
                                />
                              </div>
                            </div>
                          )}
                        </>
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-muted to-muted/50 flex items-center justify-center">
                          <Image className="w-6 h-6 sm:w-5 sm:h-5 text-muted-foreground/30" />
                        </div>
                      )}
                    </div>
                    <div className="absolute -bottom-1.5 -right-1.5">
                      <Badge className="bg-background text-foreground border shadow-sm text-[10px] h-5 sm:h-4 px-1.5 sm:px-1">
                        {alt.impactScore}
                      </Badge>
                    </div>
                  </button>
                ))}
              </div>

              <AnimatePresence>
                {showAlternatives && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-3 mt-3">
                      {alternatives
                        .filter(alt => selectedStyleFilter === "all" || alt.styleId === selectedStyleFilter)
                        .map((alt, index) => {
                          // Find matching style for label
                          const styleInfo = visualStyleFilters.find(s => s.id === alt.styleId);
                          
                          return (
                            <button
                              key={index}
                              onClick={() => onSelectAlternative(alt)}
                              className="group text-left rounded-xl border border-border bg-card hover:border-accent hover:shadow-lg active:scale-[0.98] transition-all overflow-hidden"
                            >
                              {/* Image thumbnail */}
                              <div className="relative aspect-square overflow-hidden bg-gradient-to-br from-accent/10 to-primary/5">
                                {alt.mediaUrl ? (
                                  <>
                                    <img
                                      src={alt.mediaUrl}
                                      alt={`Option ${index + 2}`}
                                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                                      onError={(e) => {
                                        e.currentTarget.src = "/placeholder.svg";
                                        e.currentTarget.classList.add("opacity-70");
                                      }}
                                    />
                                    {/* Logo overlay on alternatives */}
                                    {logoOverlayUrl && (
                                      <div className="absolute top-1.5 right-1.5 z-20">
                                        <div className="h-6 sm:h-5 max-w-14 sm:max-w-12 bg-white/90 rounded-sm shadow-sm overflow-hidden flex items-center justify-center p-0.5">
                                          <img
                                            src={logoOverlayUrl}
                                            alt="Logo"
                                            className="h-full w-auto object-contain"
                                          />
                                        </div>
                                      </div>
                                    )}
                                  </>
                                ) : (
                                  <div className="w-full h-full flex flex-col items-center justify-center gap-1 text-muted-foreground/50">
                                    <Image className="w-8 h-8" />
                                    <span className="text-[10px]">Text only</span>
                                  </div>
                                )}
                                {/* Style name badge */}
                                {styleInfo && (
                                  <div className="absolute top-2 left-2">
                                    <Badge variant="outline" className="bg-background/80 backdrop-blur-sm text-foreground border-border/50 text-[10px] py-0.5">
                                      {styleInfo.emoji} {styleInfo.label}
                                    </Badge>
                                  </div>
                                )}
                                {/* Impact score badge */}
                                <div className={`absolute ${logoOverlayUrl && alt.mediaUrl ? 'top-9 sm:top-8' : 'top-2'} right-2`}>
                                  <Badge className="bg-accent/90 text-accent-foreground text-xs py-0.5">
                                    {alt.impactScore}
                                  </Badge>
                                </div>
                                {/* AI Generated badge if applicable */}
                                {alt.mediaSource === "ai-generated" && alt.mediaUrl && (
                                  <div className="absolute bottom-2 right-2">
                                    <Badge className="bg-primary/90 text-primary-foreground border-0 text-[10px] py-0.5">
                                      <Sparkles className="w-2.5 h-2.5 mr-0.5" />
                                      AI
                                    </Badge>
                                  </div>
                                )}
                              </div>
                              {/* Caption preview */}
                              <div className="p-2.5 sm:p-2">
                                <p className="text-xs font-medium text-foreground line-clamp-2 group-hover:text-accent transition-colors">
                                  {alt.hook}
                                </p>
                              </div>
                            </button>
                          );
                        })}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Action Buttons */}
      <Card>
        <CardContent className="p-4 sm:p-4">
          {!showScheduleOptions ? (
            <div className="space-y-3 sm:space-y-3">
              <div className="flex gap-3 sm:gap-3">
                <Button 
                  variant="hero" 
                  size="lg" 
                  className="flex-1 h-12 sm:h-11 text-sm sm:text-base px-4 sm:px-4" 
                  onClick={onPostNow}
                  disabled={selectedPlatforms.length === 0 || selectedPlatforms.every(p => !connectedPlatforms.includes(p))}
                >
                  <Send className="w-5 h-5 sm:w-5 sm:h-5 mr-2 sm:mr-2 shrink-0" />
                  <span>Post Now</span>
                </Button>
                <Button variant="outline" size="lg" className="flex-1 h-12 sm:h-11 text-sm sm:text-base px-4 sm:px-4" onClick={() => setShowScheduleOptions(true)}>
                  <Calendar className="w-5 h-5 sm:w-5 sm:h-5 mr-2 sm:mr-2 shrink-0" />
                  <span>Schedule</span>
                </Button>
              </div>
              
              {/* Save for Later Button */}
              <Button 
                variant="outline" 
                size="lg" 
                className="w-full h-11 sm:h-11 text-sm sm:text-base border-accent/50 hover:bg-accent/10 hover:border-accent active:bg-accent/20"
                onClick={onSaveForLater}
                disabled={isSaving}
              >
                {isSaving ? (
                  <Loader2 className="w-5 h-5 sm:w-5 sm:h-5 mr-2 sm:mr-2 animate-spin shrink-0" />
                ) : (
                  <Bookmark className="w-5 h-5 sm:w-5 sm:h-5 mr-2 sm:mr-2 text-accent shrink-0" />
                )}
                {isSaving ? "Saving..." : "Save for Later"}
              </Button>
              
              {/* Create Video Button - only show for image/carousel posts */}
              {selectedContentType !== "video" && (
                <Button 
                  variant="outline" 
                  size="lg" 
                  className="w-full h-11 sm:h-11 text-sm sm:text-base border-primary/50 hover:bg-primary/10 hover:border-primary active:bg-primary/20"
                  onClick={onOpenVideoGenerator}
                >
                  <Film className="w-5 h-5 sm:w-5 sm:h-5 mr-2 sm:mr-2 text-primary shrink-0" />
                  <span className="truncate">Create AI Video</span>
                </Button>
              )}
            </div>
          ) : (
            <div className="space-y-3 sm:space-y-4">
              <div className="flex items-center justify-between gap-2">
                <p className="font-medium text-foreground text-sm sm:text-base truncate">Schedule for later</p>
                <Button variant="ghost" size="sm" onClick={() => setShowScheduleOptions(false)} className="h-8 px-2 text-xs sm:text-sm shrink-0">
                  Cancel
                </Button>
              </div>
              <div className="grid grid-cols-2 gap-2 sm:gap-3">
                <div>
                  <label className="text-xs sm:text-sm text-muted-foreground mb-1 block">Date</label>
                  <input
                    type="date"
                    value={scheduleDate}
                    onChange={(e) => setScheduleDate(e.target.value)}
                    min={new Date().toISOString().split("T")[0]}
                    className="w-full h-9 sm:h-10 px-2 sm:px-3 text-sm rounded-lg border border-border bg-background text-foreground"
                  />
                </div>
                <div>
                  <label className="text-xs sm:text-sm text-muted-foreground mb-1 block">Time</label>
                  <input
                    type="time"
                    value={scheduleTime}
                    onChange={(e) => setScheduleTime(e.target.value)}
                    className="w-full h-9 sm:h-10 px-2 sm:px-3 text-sm rounded-lg border border-border bg-background text-foreground"
                  />
                </div>
              </div>
              <div className="flex items-center gap-1.5 sm:gap-2 text-[10px] sm:text-xs text-muted-foreground bg-secondary/50 p-2 sm:p-3 rounded-lg">
                <Clock className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                <span className="truncate">
                  AI recommends <strong>6:00 PM</strong> for max engagement
                </span>
              </div>
              <Button variant="hero" size="lg" className="w-full h-10 sm:h-11 text-sm sm:text-base" onClick={onSchedule}>
                <Calendar className="w-4 h-4 sm:w-5 sm:h-5 mr-1.5 sm:mr-2 shrink-0" />
                Schedule Post
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Start Over */}
      <div className="text-center pb-4 sm:pb-0">
        <Button variant="ghost" size="sm" onClick={onResetFlow} className="text-muted-foreground h-8 text-xs sm:text-sm">
          <RefreshCw className="w-3.5 h-3.5 sm:w-4 sm:h-4 mr-1 shrink-0" />
          <span className="truncate">Start over</span>
        </Button>
      </div>

      {/* Fullscreen Image Preview Modal - Mobile Only */}
      <AnimatePresence>
        {showFullscreenPreview && generatedContent.mediaUrl && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black flex items-center justify-center sm:hidden"
            onClick={() => setShowFullscreenPreview(false)}
          >
            {/* Close button */}
            <button
              onClick={() => setShowFullscreenPreview(false)}
              className="absolute top-4 right-4 z-10 p-2 rounded-full bg-white/10 backdrop-blur-sm text-white hover:bg-white/20 transition-colors"
            >
              <X className="w-6 h-6" />
            </button>

            {/* Download button */}
            <a
              href={generatedContent.mediaUrl}
              download={`content-${Date.now()}.jpg`}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="absolute top-4 left-4 z-10 p-2 rounded-full bg-white/10 backdrop-blur-sm text-white hover:bg-white/20 transition-colors"
            >
              <Download className="w-6 h-6" />
            </a>

            {/* Image */}
            <motion.img
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              transition={{ type: "spring", damping: 25, stiffness: 300 }}
              src={generatedContent.mediaUrl}
              alt="Full screen preview"
              className="max-w-full max-h-full object-contain p-4"
              onClick={(e) => e.stopPropagation()}
              onError={(e) => {
                e.currentTarget.src = "/placeholder.svg";
              }}
            />

            {/* Tap to close hint */}
            <div className="absolute bottom-8 left-0 right-0 text-center">
              <p className="text-white/60 text-sm">Tap anywhere to close</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
