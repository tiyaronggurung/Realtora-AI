import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  Play,
  Pause,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Copy,
  Check,
  Download,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";
import { generateVideo, downloadBlob } from "@/lib/video-generator";

interface GeneratedOption {
  id: number;
  hook: string;
  script: string;
  caption: string;
  hashtags: string[];
  impactScore: number;
  thumbnail?: string;
  generatedImage?: string | null;
  userMedia?: string;
}

interface ContentPreviewModalProps {
  open: boolean;
  onClose: () => void;
  option: GeneratedOption;
  allMedia: string[];
  contentType: "video" | "image" | "carousel";
  onSelect: () => void;
}

export function ContentPreviewModal({
  open,
  onClose,
  option,
  allMedia,
  contentType,
  onSelect,
}: ContentPreviewModalProps) {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [copiedCaption, setCopiedCaption] = useState(false);
  const [copiedScript, setCopiedScript] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);

  // Determine images to show in slideshow
  const slideshowImages = allMedia.length > 0 
    ? allMedia 
    : option.generatedImage 
      ? [option.generatedImage] 
      : option.thumbnail 
        ? [option.thumbnail] 
        : [];

  // Auto-play slideshow
  useEffect(() => {
    if (!isPlaying || slideshowImages.length <= 1) return;
    
    const interval = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % slideshowImages.length);
    }, 2000); // 2 seconds per slide for 10-sec video with 5 images

    return () => clearInterval(interval);
  }, [isPlaying, slideshowImages.length]);

  // Reset when modal opens
  useEffect(() => {
    if (open) {
      setCurrentSlide(0);
      setIsPlaying(false);
    }
  }, [open]);

  const nextSlide = useCallback(() => {
    setCurrentSlide((prev) => (prev + 1) % slideshowImages.length);
  }, [slideshowImages.length]);

  const prevSlide = useCallback(() => {
    setCurrentSlide((prev) => (prev - 1 + slideshowImages.length) % slideshowImages.length);
  }, [slideshowImages.length]);

  const togglePlay = () => {
    setIsPlaying(!isPlaying);
  };

  const copyToClipboard = async (text: string, type: "caption" | "script") => {
    await navigator.clipboard.writeText(text);
    if (type === "caption") {
      setCopiedCaption(true);
      setTimeout(() => setCopiedCaption(false), 2000);
    } else {
      setCopiedScript(true);
      setTimeout(() => setCopiedScript(false), 2000);
    }
    toast.success(`${type === "caption" ? "Caption" : "Script"} copied!`);
  };

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (!open || isExporting) return;
    if (e.key === "Escape") onClose();
    if (e.key === "ArrowLeft") prevSlide();
    if (e.key === "ArrowRight") nextSlide();
    if (e.key === " ") {
      e.preventDefault();
      togglePlay();
    }
  }, [open, onClose, prevSlide, nextSlide, isExporting]);

  const handleExportVideo = async () => {
    if (slideshowImages.length === 0) {
      toast.error("No images available for video export");
      return;
    }

    setIsExporting(true);
    setExportProgress(0);

    try {
      toast.info("Generating video...", { duration: 2000 });

      const videoBlob = await generateVideo({
        images: slideshowImages,
        hook: option.hook,
        caption: option.caption,
        impactScore: option.impactScore,
        duration: 10,
        onProgress: setExportProgress,
      });

      const filename = `content-${option.id}-${Date.now()}.webm`;
      downloadBlob(videoBlob, filename);

      toast.success("Video downloaded successfully!");
    } catch (error) {
      console.error("Video export failed:", error);
      toast.error("Failed to generate video. Please try again.");
    } finally {
      setIsExporting(false);
      setExportProgress(0);
    }
  };

  useEffect(() => {
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleKeyDown]);

  if (!open) return null;

  const fullCaption = option.caption + "\n\n" + option.hashtags.map(h => `#${h}`).join(" ");

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-black/95 backdrop-blur-sm flex"
          onClick={onClose}
        >
          {/* Close button */}
          <button
            onClick={onClose}
            className="absolute top-4 right-4 z-50 p-2 rounded-full bg-white/10 hover:bg-white/20 transition-colors"
          >
            <X className="w-6 h-6 text-white" />
          </button>

          {/* Main content area */}
          <div 
            className="flex flex-col lg:flex-row w-full h-full"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Left: Image/Video Preview */}
            <div className="flex-1 flex items-center justify-center p-4 lg:p-8 relative">
              <div className="relative w-full max-w-md aspect-[9/16] bg-black/50 rounded-2xl overflow-hidden shadow-2xl">
                {/* Slideshow */}
                <AnimatePresence mode="wait">
                  {slideshowImages.length > 0 && (
                    <motion.img
                      key={currentSlide}
                      src={slideshowImages[currentSlide]}
                      alt={`Slide ${currentSlide + 1}`}
                      className="absolute inset-0 w-full h-full object-cover"
                      initial={{ opacity: 0, scale: 1.1 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      transition={{ duration: 0.5 }}
                    />
                  )}
                </AnimatePresence>

                {/* Overlay (badges only) */}
                <div className="absolute top-4 left-4">
                  <Badge className="bg-accent text-accent-foreground">
                    <Sparkles className="w-3 h-3 mr-1" />
                    Impact: {option.impactScore}
                  </Badge>
                </div>

                {/* Play/Pause controls for slideshow */}
                {slideshowImages.length > 1 && (
                  <>
                    {/* Navigation arrows */}
                    <button
                      onClick={prevSlide}
                      className="absolute left-2 top-1/2 -translate-y-1/2 p-2 rounded-full bg-black/50 hover:bg-black/70 transition-colors"
                    >
                      <ChevronLeft className="w-5 h-5 text-white" />
                    </button>
                    <button
                      onClick={nextSlide}
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-2 rounded-full bg-black/50 hover:bg-black/70 transition-colors"
                    >
                      <ChevronRight className="w-5 h-5 text-white" />
                    </button>

                    {/* Progress dots */}
                    <div className="absolute bottom-20 left-1/2 -translate-x-1/2 flex gap-1.5">
                      {slideshowImages.map((_, i) => (
                        <button
                          key={i}
                          onClick={() => setCurrentSlide(i)}
                          className={`w-2 h-2 rounded-full transition-all ${
                            i === currentSlide ? "bg-white w-4" : "bg-white/50"
                          }`}
                        />
                      ))}
                    </div>
                  </>
                )}

                {/* Play button overlay - only for video or carousel with multiple images */}
                {(contentType === "video" || slideshowImages.length > 1) && (
                  <button
                    onClick={togglePlay}
                    className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 p-4 rounded-full bg-white/20 hover:bg-white/30 backdrop-blur-sm transition-all hover:scale-110"
                  >
                    {isPlaying ? (
                      <Pause className="w-8 h-8 text-white" />
                    ) : (
                      <Play className="w-8 h-8 text-white ml-1" />
                    )}
                  </button>
                )}

                {/* Content type indicator */}
                <div className="absolute top-4 right-4">
                  <Badge variant="secondary" className="bg-black/50 text-white border-0">
                    {contentType === "video" ? "AI Reel" : contentType === "carousel" ? "Carousel" : "Image"}
                  </Badge>
                </div>
              </div>
            </div>

            {/* Right: Script & Caption */}
            <div className="w-full lg:w-[400px] bg-card/95 backdrop-blur-sm border-l border-border flex flex-col max-h-[50vh] lg:max-h-full">
              <ScrollArea className="flex-1 p-6">
                <div className="space-y-6">
                  {/* Option header */}
                  <div className="flex items-center justify-between">
                    <h2 className="text-xl font-bold text-foreground">Option {option.id}</h2>
                    <Badge variant={option.impactScore >= 80 ? "success" : "secondary"}>
                      Impact: {option.impactScore}
                    </Badge>
                  </div>

                  {/* Hook */}
                  <div>
                    <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-2">
                      Hook
                    </h3>
                    <p className="text-lg font-medium text-foreground">"{option.hook}"</p>
                  </div>

                  {/* Script */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                        Script
                      </h3>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => copyToClipboard(option.script, "script")}
                        className="h-7 text-xs"
                      >
                        {copiedScript ? (
                          <Check className="w-3 h-3 mr-1" />
                        ) : (
                          <Copy className="w-3 h-3 mr-1" />
                        )}
                        {copiedScript ? "Copied" : "Copy"}
                      </Button>
                    </div>
                    <div className="p-4 rounded-lg bg-secondary/50 border border-border">
                      <p className="text-sm text-foreground whitespace-pre-wrap leading-relaxed">
                        {option.script}
                      </p>
                    </div>
                  </div>

                  {/* Caption */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                        Caption
                      </h3>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => copyToClipboard(fullCaption, "caption")}
                        className="h-7 text-xs"
                      >
                        {copiedCaption ? (
                          <Check className="w-3 h-3 mr-1" />
                        ) : (
                          <Copy className="w-3 h-3 mr-1" />
                        )}
                        {copiedCaption ? "Copied" : "Copy"}
                      </Button>
                    </div>
                    <div className="p-4 rounded-lg bg-secondary/50 border border-border">
                      <p className="text-sm text-foreground mb-3">{option.caption}</p>
                      <div className="flex flex-wrap gap-1">
                        {option.hashtags.map((tag, i) => (
                          <Badge key={i} variant="outline" className="text-xs text-accent">
                            #{tag}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </ScrollArea>

              {/* Action buttons */}
              <div className="p-4 border-t border-border bg-card space-y-3">
                {/* Export progress */}
                {isExporting && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Generating video...</span>
                      <span className="text-foreground font-medium">{exportProgress}%</span>
                    </div>
                    <Progress value={exportProgress} className="h-2" />
                  </div>
                )}

                {/* Download button - only for video type */}
                {contentType === "video" && slideshowImages.length > 0 && (
                  <Button
                    variant="outline"
                    className="w-full"
                    size="lg"
                    onClick={handleExportVideo}
                    disabled={isExporting}
                  >
                    {isExporting ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Exporting...
                      </>
                    ) : (
                      <>
                        <Download className="w-4 h-4 mr-2" />
                        Download Video
                      </>
                    )}
                  </Button>
                )}

                <Button
                  variant="hero"
                  className="w-full"
                  size="lg"
                  onClick={() => {
                    onSelect();
                    onClose();
                  }}
                  disabled={isExporting}
                >
                  <Check className="w-4 h-4 mr-2" />
                  Select This Option
                </Button>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
