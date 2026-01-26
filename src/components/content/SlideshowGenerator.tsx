import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Images,
  Video,
  Play,
  Pause,
  ChevronLeft,
  ChevronRight,
  Clock,
  Music,
  Download,
  Plus,
  X,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { toast } from "sonner";

interface SlideshowGeneratorProps {
  onVideoGenerated?: (videoUrl: string) => void;
}

const transitionStyles = [
  { id: "fade", label: "Fade" },
  { id: "slide", label: "Slide" },
  { id: "zoom", label: "Zoom" },
  { id: "blur", label: "Blur" },
];

const musicOptions = [
  { id: "none", label: "No Music" },
  { id: "upbeat", label: "Upbeat" },
  { id: "calm", label: "Calm & Professional" },
  { id: "luxury", label: "Luxury Vibes" },
  { id: "energetic", label: "Energetic" },
];

export function SlideshowGenerator({ onVideoGenerated }: SlideshowGeneratorProps) {
  const [images, setImages] = useState<string[]>([]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [transition, setTransition] = useState("fade");
  const [duration, setDuration] = useState([3]); // seconds per slide
  const [music, setMusic] = useState("none");
  const [isGenerating, setIsGenerating] = useState(false);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    Array.from(files).forEach((file) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        setImages((prev) => [...prev, event.target?.result as string]);
      };
      reader.readAsDataURL(file);
    });
  };

  const removeImage = (index: number) => {
    setImages((prev) => prev.filter((_, i) => i !== index));
    if (currentSlide >= images.length - 1) {
      setCurrentSlide(Math.max(0, images.length - 2));
    }
  };

  const nextSlide = () => {
    setCurrentSlide((prev) => (prev + 1) % images.length);
  };

  const prevSlide = () => {
    setCurrentSlide((prev) => (prev - 1 + images.length) % images.length);
  };

  const generateVideo = async () => {
    if (images.length < 2) {
      toast.error("Add at least 2 images to create a slideshow");
      return;
    }

    setIsGenerating(true);
    
    // Simulate video generation
    await new Promise((resolve) => setTimeout(resolve, 3000));
    
    toast.success("Slideshow video generated! Download will start shortly.");
    onVideoGenerated?.("generated-slideshow.mp4");
    setIsGenerating(false);
  };

  const getTransitionClass = () => {
    switch (transition) {
      case "slide":
        return "translate-x-0";
      case "zoom":
        return "scale-100";
      case "blur":
        return "blur-0";
      default:
        return "opacity-100";
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Images className="w-5 h-5 text-accent" />
          Carousel to Video
        </CardTitle>
        <CardDescription>
          Convert multiple images into a 10-second slideshow video
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Image Upload */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium text-foreground">
              Images ({images.length}/10)
            </label>
            <label className="cursor-pointer">
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={handleImageUpload}
                className="hidden"
                disabled={images.length >= 10}
              />
              <Button variant="outline" size="sm" asChild disabled={images.length >= 10}>
                <span>
                  <Plus className="w-4 h-4 mr-2" />
                  Add Images
                </span>
              </Button>
            </label>
          </div>

          {/* Image Thumbnails */}
          {images.length > 0 ? (
            <div className="flex gap-2 overflow-x-auto pb-2">
              {images.map((img, index) => (
                <div
                  key={index}
                  className={`relative flex-shrink-0 w-16 h-16 rounded-lg overflow-hidden cursor-pointer ring-2 transition-all ${
                    currentSlide === index ? "ring-accent" : "ring-transparent"
                  }`}
                  onClick={() => setCurrentSlide(index)}
                >
                  <img src={img} alt={`Slide ${index + 1}`} className="w-full h-full object-contain" />
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      removeImage(index);
                    }}
                    className="absolute top-0.5 right-0.5 w-5 h-5 bg-destructive text-destructive-foreground rounded-full flex items-center justify-center hover:bg-destructive/90"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="border-2 border-dashed border-border rounded-xl p-8 text-center">
              <Images className="w-10 h-10 text-muted-foreground mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">
                Upload images to create your slideshow
              </p>
            </div>
          )}
        </div>

        {/* Preview */}
        {images.length > 0 && (
          <div className="space-y-3">
            <label className="text-sm font-medium text-foreground">Preview</label>
            <div className="relative aspect-[9/16] max-h-80 bg-secondary rounded-xl overflow-hidden mx-auto">
              <AnimatePresence mode="wait">
                <motion.img
                  key={currentSlide}
                  src={images[currentSlide]}
                  alt={`Preview ${currentSlide + 1}`}
                  className="w-full h-full object-cover"
                  initial={{ opacity: 0, scale: transition === "zoom" ? 1.1 : 1 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: transition === "zoom" ? 0.9 : 1 }}
                  transition={{ duration: 0.5 }}
                />
              </AnimatePresence>

              {/* Controls */}
              <div className="absolute inset-x-0 bottom-0 p-4 bg-gradient-to-t from-black/50 to-transparent">
                <div className="flex items-center justify-center gap-3">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-white hover:bg-white/20"
                    onClick={prevSlide}
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-10 w-10 text-white hover:bg-white/20"
                    onClick={() => setIsPlaying(!isPlaying)}
                  >
                    {isPlaying ? <Pause className="w-6 h-6" /> : <Play className="w-6 h-6" />}
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-white hover:bg-white/20"
                    onClick={nextSlide}
                  >
                    <ChevronRight className="w-5 h-5" />
                  </Button>
                </div>
                <div className="text-center text-white/80 text-xs mt-2">
                  {currentSlide + 1} / {images.length}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Settings */}
        <div className="grid gap-4 sm:grid-cols-2">
          {/* Transition */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground flex items-center gap-2">
              <Video className="w-4 h-4 text-muted-foreground" />
              Transition
            </label>
            <Select value={transition} onValueChange={setTransition}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {transitionStyles.map((style) => (
                  <SelectItem key={style.id} value={style.id}>
                    {style.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Music */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground flex items-center gap-2">
              <Music className="w-4 h-4 text-muted-foreground" />
              Background Music
            </label>
            <Select value={music} onValueChange={setMusic}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {musicOptions.map((option) => (
                  <SelectItem key={option.id} value={option.id}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Duration */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium text-foreground flex items-center gap-2">
              <Clock className="w-4 h-4 text-muted-foreground" />
              Duration per Slide
            </label>
            <span className="text-sm text-muted-foreground">{duration[0]}s</span>
          </div>
          <Slider
            value={duration}
            onValueChange={setDuration}
            min={1}
            max={5}
            step={0.5}
          />
          <div className="text-xs text-muted-foreground text-center">
            Total duration: ~{(images.length * duration[0]).toFixed(1)}s
          </div>
        </div>

        {/* Generate Button */}
        <Button
          onClick={generateVideo}
          disabled={images.length < 2 || isGenerating}
          className="w-full"
          size="lg"
        >
          {isGenerating ? (
            <>
              <Loader2 className="w-5 h-5 mr-2 animate-spin" />
              Generating Video...
            </>
          ) : (
            <>
              <Download className="w-5 h-5 mr-2" />
              Generate Slideshow Video
            </>
          )}
        </Button>
      </CardContent>
    </Card>
  );
}
