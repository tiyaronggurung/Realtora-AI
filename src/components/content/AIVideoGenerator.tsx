import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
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
  Sparkles,
  Type,
  Palette,
  Zap,
  Film,
  Wand2,
  Image as ImageIcon,
  Settings2,
  Check,
  Upload,
  Save,
  FolderPlus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { generateVideo, downloadBlob } from "@/lib/video-generator";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

interface AIVideoGeneratorProps {
  onVideoGenerated?: (videoUrl: string) => void;
  initialImages?: string[];
  initialHook?: string;
  initialCaption?: string;
}

const transitionStyles = [
  { id: "fade", label: "Fade", icon: "✨", description: "Smooth crossfade" },
  { id: "slide", label: "Slide", icon: "➡️", description: "Horizontal slide" },
  { id: "zoom", label: "Zoom", icon: "🔍", description: "Ken Burns effect" },
  { id: "blur", label: "Blur", icon: "💫", description: "Blur transition" },
  { id: "wipe", label: "Wipe", icon: "🎬", description: "Cinematic wipe" },
];

const aspectRatios = [
  { id: "9:16", label: "9:16 Vertical", width: 1080, height: 1920, best: "Reels/TikTok" },
  { id: "1:1", label: "1:1 Square", width: 1080, height: 1080, best: "Instagram Feed" },
  { id: "16:9", label: "16:9 Horizontal", width: 1920, height: 1080, best: "YouTube" },
  { id: "4:5", label: "4:5 Portrait", width: 1080, height: 1350, best: "Instagram" },
];

const textStyles = [
  { id: "modern", label: "Modern", font: "Inter", weight: "700" },
  { id: "elegant", label: "Elegant", font: "Playfair Display", weight: "600" },
  { id: "bold", label: "Bold Impact", font: "Impact", weight: "900" },
  { id: "minimal", label: "Minimal", font: "Helvetica", weight: "300" },
];

const colorPresets = [
  { id: "purple", primary: "#8B5CF6", secondary: "#A78BFA", name: "Royal Purple" },
  { id: "blue", primary: "#3B82F6", secondary: "#60A5FA", name: "Ocean Blue" },
  { id: "gold", primary: "#F59E0B", secondary: "#FBBF24", name: "Luxury Gold" },
  { id: "emerald", primary: "#10B981", secondary: "#34D399", name: "Fresh Green" },
  { id: "rose", primary: "#F43F5E", secondary: "#FB7185", name: "Rose Pink" },
  { id: "white", primary: "#FFFFFF", secondary: "#F3F4F6", name: "Clean White" },
];

export function AIVideoGenerator({ 
  onVideoGenerated, 
  initialImages = [],
  initialHook = "",
  initialCaption = ""
}: AIVideoGeneratorProps) {
  const { user } = useAuth();
  const [images, setImages] = useState<string[]>(initialImages);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [transition, setTransition] = useState("zoom");
  const [duration, setDuration] = useState([2.5]);
  const [aspectRatio, setAspectRatio] = useState("9:16");
  const [textStyle, setTextStyle] = useState("modern");
  const [colorPreset, setColorPreset] = useState("purple");
  
  // Text overlays
  const [hook, setHook] = useState(initialHook);
  const [caption, setCaption] = useState(initialCaption);
  const [showImpactScore, setShowImpactScore] = useState(true);
  const [impactScore] = useState(Math.floor(Math.random() * 20) + 80);
  
  // AI Image Generation state
  const [videoPrompt, setVideoPrompt] = useState("");
  const [isGeneratingImages, setIsGeneratingImages] = useState(false);
  const [imageGenProgress, setImageGenProgress] = useState(0);
  const [selectedVideoStyle, setSelectedVideoStyle] = useState("professional");
  
  // Generation state
  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [generatedVideo, setGeneratedVideo] = useState<Blob | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [savedToLibrary, setSavedToLibrary] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const playIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Auto-play slideshow
  useEffect(() => {
    if (isPlaying && images.length > 1) {
      playIntervalRef.current = setInterval(() => {
        setCurrentSlide((prev) => (prev + 1) % images.length);
      }, duration[0] * 1000);
    }
    
    return () => {
      if (playIntervalRef.current) {
        clearInterval(playIntervalRef.current);
      }
    };
  }, [isPlaying, images.length, duration]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    Array.from(files).forEach((file) => {
      if (images.length >= 10) {
        toast.error("Maximum 10 images allowed");
        return;
      }
      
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

  const moveImage = (index: number, direction: "left" | "right") => {
    const newImages = [...images];
    const newIndex = direction === "left" ? index - 1 : index + 1;
    if (newIndex < 0 || newIndex >= images.length) return;
    
    [newImages[index], newImages[newIndex]] = [newImages[newIndex], newImages[index]];
    setImages(newImages);
  };

  const nextSlide = () => setCurrentSlide((prev) => (prev + 1) % images.length);
  const prevSlide = () => setCurrentSlide((prev) => (prev - 1 + images.length) % images.length);

  // Video style options for AI generation
  const videoStyles = [
    { id: "luxury", label: "Luxury", emoji: "✨" },
    { id: "modern", label: "Modern", emoji: "🏢" },
    { id: "cozy", label: "Cozy", emoji: "🏡" },
    { id: "professional", label: "Professional", emoji: "📸" },
    { id: "vibrant", label: "Vibrant", emoji: "🌈" },
  ];

  // Generate AI images for video from prompt
  const handleGenerateAIImages = async () => {
    if (!videoPrompt.trim()) {
      toast.error("Please enter a prompt for your video");
      return;
    }

    setIsGeneratingImages(true);
    setImageGenProgress(0);
    setImages([]);

    try {
      // Generate 5 images for the video slideshow
      const generatedImages: string[] = [];
      const imagePrompts = [
        `${videoPrompt} - establishing shot, wide angle`,
        `${videoPrompt} - interior detail shot, close up`,
        `${videoPrompt} - lifestyle scene, people enjoying`,
        `${videoPrompt} - architectural feature highlight`,
        `${videoPrompt} - sunset golden hour ambiance`,
      ];

      for (let i = 0; i < 5; i++) {
        setImageGenProgress(((i) / 5) * 100);
        
        const { data, error } = await supabase.functions.invoke("smart-content-generator", {
          body: {
            prompt: imagePrompts[i],
            userId: user?.id,
            contentType: "image",
            imageStyle: selectedVideoStyle,
            autoSelectMedia: false,
            applyBrandKit: true,
          },
        });

        if (error) {
          console.error(`Image ${i + 1} generation error:`, error);
          continue;
        }

        // Get the AI-generated image from the first option
        const imageUrl = data?.options?.[0]?.finalMedia;
        if (imageUrl) {
          generatedImages.push(imageUrl);
        }
        
        setImageGenProgress(((i + 1) / 5) * 100);
      }

      if (generatedImages.length === 0) {
        toast.error("Failed to generate images. Please try again.");
        return;
      }

      setImages(generatedImages);
      
      // Auto-generate hook from prompt if not set
      if (!hook.trim()) {
        setHook(videoPrompt.slice(0, 50) + (videoPrompt.length > 50 ? "..." : ""));
      }

      toast.success(`${generatedImages.length} AI images generated!`);
    } catch (error) {
      console.error("AI image generation failed:", error);
      toast.error("Failed to generate AI images");
    } finally {
      setIsGeneratingImages(false);
      setImageGenProgress(100);
    }
  };

  const selectedAspectRatio = aspectRatios.find(r => r.id === aspectRatio) || aspectRatios[0];
  const selectedColor = colorPresets.find(c => c.id === colorPreset) || colorPresets[0];

  const handleGenerateVideo = async () => {
    if (images.length < 1) {
      toast.error("Add at least 1 image to create a video");
      return;
    }

    if (!hook.trim()) {
      toast.error("Add a hook text for your video");
      return;
    }

    setIsGenerating(true);
    setProgress(0);
    setGeneratedVideo(null);
    setSavedToLibrary(false);

    try {
      const videoBlob = await generateVideo({
        images,
        hook,
        caption,
        impactScore: showImpactScore ? impactScore : 0,
        duration: Math.min(15, images.length * duration[0]),
        fps: 30,
        width: selectedAspectRatio.width,
        height: selectedAspectRatio.height,
        transition: transition as 'fade' | 'slide' | 'zoom' | 'blur' | 'wipe',
        onProgress: setProgress,
      });

      setGeneratedVideo(videoBlob);
      toast.success("Video generated successfully!");
      onVideoGenerated?.(URL.createObjectURL(videoBlob));
    } catch (error) {
      console.error("Video generation failed:", error);
      toast.error("Failed to generate video. Please try again.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDownload = () => {
    if (!generatedVideo) return;
    downloadBlob(generatedVideo, `realtora-video-${Date.now()}.webm`);
    toast.success("Video downloaded!");
  };

  const handleSaveToLibrary = async () => {
    if (!generatedVideo || !user) {
      toast.error("Please generate a video first");
      return;
    }

    setIsSaving(true);
    try {
      const fileName = `video-${Date.now()}.webm`;
      const filePath = `${user.id}/${fileName}`;

      // Upload to Supabase storage
      const { error: uploadError } = await supabase.storage
        .from("user-media")
        .upload(filePath, generatedVideo, {
          contentType: "video/webm",
          upsert: false,
        });

      if (uploadError) throw uploadError;

      // Get public URL
      const { data: urlData } = supabase.storage
        .from("user-media")
        .getPublicUrl(filePath);

      // Add to media library database
      const { error: dbError } = await supabase.from("media_library").insert({
        user_id: user.id,
        file_name: fileName,
        file_path: urlData.publicUrl,
        file_type: "video",
        mime_type: "video/webm",
        file_size: generatedVideo.size,
        description: hook ? `AI Video: ${hook.slice(0, 100)}` : "AI Generated Video",
        tags: ["ai-generated", "video"],
      });

      if (dbError) throw dbError;

      setSavedToLibrary(true);
      toast.success("Video saved to Media Library!");
    } catch (error) {
      console.error("Failed to save video:", error);
      toast.error("Failed to save video to library");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="text-center space-y-2">
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r from-primary/20 to-accent/20 border border-primary/30">
          <Sparkles className="w-4 h-4 text-primary" />
          <span className="text-sm font-medium">AI Video Generator</span>
        </div>
        <h2 className="text-2xl md:text-3xl font-bold">
          Create <span className="text-gradient-hero">Stunning Videos</span> in Seconds
        </h2>
        <p className="text-muted-foreground max-w-lg mx-auto">
          Transform your images into professional real estate videos with AI-powered transitions, text overlays, and Ken Burns effects.
        </p>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Left Panel - Preview */}
        <Card className="bg-card/80 backdrop-blur-xl border-border/50">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Film className="w-5 h-5 text-primary" />
              Video Preview
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Preview Window */}
            <div 
              className="relative bg-secondary rounded-xl overflow-hidden mx-auto"
              style={{ 
                aspectRatio: aspectRatio.replace(":", "/"),
                maxHeight: "400px"
              }}
            >
              {images.length > 0 ? (
                <>
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={currentSlide}
                      className="absolute inset-0"
                      initial={{ 
                        opacity: 0, 
                        scale: transition === "zoom" ? 1.1 : 1,
                        x: transition === "slide" ? "100%" : 0,
                        filter: transition === "blur" ? "blur(10px)" : "none"
                      }}
                      animate={{ 
                        opacity: 1, 
                        scale: 1,
                        x: 0,
                        filter: "none"
                      }}
                      exit={{ 
                        opacity: 0, 
                        scale: transition === "zoom" ? 0.9 : 1,
                        x: transition === "slide" ? "-100%" : 0,
                        filter: transition === "blur" ? "blur(10px)" : "none"
                      }}
                      transition={{ duration: 0.5, ease: "easeInOut" }}
                    >
                      <img
                        src={images[currentSlide]}
                        alt={`Slide ${currentSlide + 1}`}
                        className="w-full h-full object-cover"
                      />
                    </motion.div>
                  </AnimatePresence>

                  {/* Gradient Overlays */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/30 pointer-events-none" />

                  {/* Impact Score Badge */}
                  {showImpactScore && (
                    <motion.div 
                      className="absolute top-4 left-4"
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                    >
                      <Badge 
                        className="px-3 py-1.5 text-sm font-bold shadow-lg"
                        style={{ 
                          background: `linear-gradient(135deg, ${selectedColor.primary}, ${selectedColor.secondary})`,
                          color: colorPreset === "white" ? "#1a1a1a" : "white"
                        }}
                      >
                        <Sparkles className="w-3.5 h-3.5 mr-1.5" />
                        Impact: {impactScore}
                      </Badge>
                    </motion.div>
                  )}

                  {/* Text Overlay */}
                  <div className="absolute inset-x-4 bottom-16 space-y-2 text-center">
                    {hook && (
                      <motion.p
                        className="text-white text-lg md:text-xl font-bold drop-shadow-lg"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                      >
                        "{hook}"
                      </motion.p>
                    )}
                    {caption && (
                      <motion.p
                        className="text-white/80 text-sm drop-shadow-md line-clamp-2"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 0.2 }}
                      >
                        {caption.slice(0, 80)}...
                      </motion.p>
                    )}
                  </div>

                  {/* Playback Controls */}
                  <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black/70 to-transparent">
                    <div className="flex items-center justify-center gap-2">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-white hover:bg-white/20"
                        onClick={prevSlide}
                        disabled={images.length <= 1}
                      >
                        <ChevronLeft className="w-5 h-5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-10 w-10 text-white hover:bg-white/20 rounded-full border border-white/30"
                        onClick={() => setIsPlaying(!isPlaying)}
                      >
                        {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-0.5" />}
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-white hover:bg-white/20"
                        onClick={nextSlide}
                        disabled={images.length <= 1}
                      >
                        <ChevronRight className="w-5 h-5" />
                      </Button>
                    </div>
                    {images.length > 1 && (
                      <div className="flex justify-center gap-1 mt-2">
                        {images.map((_, i) => (
                          <button
                            key={i}
                            onClick={() => setCurrentSlide(i)}
                            className={`w-2 h-2 rounded-full transition-all ${
                              currentSlide === i ? "bg-white w-4" : "bg-white/40"
                            }`}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center">
                  {isGeneratingImages ? (
                    <>
                      <motion.div
                        animate={{ rotate: 360 }}
                        transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                        className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mb-4"
                      >
                        <Sparkles className="w-8 h-8 text-primary" />
                      </motion.div>
                      <h3 className="font-semibold text-foreground mb-1">Generating AI Images...</h3>
                      <p className="text-sm text-muted-foreground mb-4">
                        Creating {5} unique images for your video
                      </p>
                      <div className="w-full max-w-xs">
                        <Progress value={imageGenProgress} className="h-2" />
                        <p className="text-xs text-muted-foreground mt-2">{Math.round(imageGenProgress)}% complete</p>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mb-4">
                        <Wand2 className="w-8 h-8 text-primary" />
                      </div>
                      <h3 className="font-semibold text-foreground mb-1">Create AI Video</h3>
                      <p className="text-sm text-muted-foreground mb-4">
                        Describe your video and AI will generate images
                      </p>
                      
                      {/* AI Prompt Input */}
                      <div className="w-full space-y-3">
                        <Textarea
                          value={videoPrompt}
                          onChange={(e) => setVideoPrompt(e.target.value)}
                          placeholder="e.g., Luxury modern home with pool, stunning kitchen, sunset views..."
                          className="min-h-[80px] bg-background/80 text-sm"
                        />
                        
                        {/* Style selector */}
                        <div className="flex flex-wrap justify-center gap-2">
                          {videoStyles.map((style) => (
                            <button
                              key={style.id}
                              onClick={() => setSelectedVideoStyle(style.id)}
                              className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all ${
                                selectedVideoStyle === style.id
                                  ? "bg-primary text-primary-foreground"
                                  : "bg-secondary text-foreground hover:bg-secondary/80"
                              }`}
                            >
                              {style.emoji} {style.label}
                            </button>
                          ))}
                        </div>

                        <div className="flex gap-2">
                          <Button
                            onClick={handleGenerateAIImages}
                            disabled={!videoPrompt.trim()}
                            className="flex-1 bg-gradient-primary"
                          >
                            <Sparkles className="w-4 h-4 mr-2" />
                            Generate AI Images
                          </Button>
                          <Button
                            variant="outline"
                            onClick={() => fileInputRef.current?.click()}
                          >
                            <Upload className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>

            {/* Image Thumbnails */}
            {images.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-muted-foreground">
                    {images.length}/10 images
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={images.length >= 10}
                  >
                    <Plus className="w-4 h-4 mr-1" />
                    Add More
                  </Button>
                </div>
                <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-thin">
                  {images.map((img, index) => (
                    <motion.div
                      key={index}
                      layout
                      className={`relative flex-shrink-0 w-16 h-16 rounded-lg overflow-hidden cursor-pointer ring-2 transition-all group ${
                        currentSlide === index ? "ring-primary shadow-glow" : "ring-transparent hover:ring-border"
                      }`}
                      onClick={() => setCurrentSlide(index)}
                    >
                      <img src={img} alt={`Slide ${index + 1}`} className="w-full h-full object-cover" />
                      <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            removeImage(index);
                          }}
                          className="w-6 h-6 bg-destructive text-destructive-foreground rounded-full flex items-center justify-center"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                      <div className="absolute bottom-0.5 right-0.5 bg-black/70 text-white text-[10px] px-1 rounded">
                        {index + 1}
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={handleImageUpload}
              className="hidden"
            />
          </CardContent>
        </Card>

        {/* Right Panel - Settings */}
        <Card className="bg-card/80 backdrop-blur-xl border-border/50">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Settings2 className="w-5 h-5 text-primary" />
              Video Settings
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="content" className="space-y-4">
              <TabsList className="grid grid-cols-3 w-full">
                <TabsTrigger value="content" className="text-xs sm:text-sm">
                  <Type className="w-4 h-4 mr-1.5 hidden sm:block" />
                  Content
                </TabsTrigger>
                <TabsTrigger value="style" className="text-xs sm:text-sm">
                  <Palette className="w-4 h-4 mr-1.5 hidden sm:block" />
                  Style
                </TabsTrigger>
                <TabsTrigger value="output" className="text-xs sm:text-sm">
                  <Video className="w-4 h-4 mr-1.5 hidden sm:block" />
                  Output
                </TabsTrigger>
              </TabsList>

              {/* Content Tab */}
              <TabsContent value="content" className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium flex items-center gap-2">
                    <Zap className="w-4 h-4 text-accent" />
                    Hook Text
                  </label>
                  <Input
                    value={hook}
                    onChange={(e) => setHook(e.target.value)}
                    placeholder="e.g., Your dream home awaits..."
                    className="bg-background/50"
                  />
                  <p className="text-xs text-muted-foreground">
                    The main attention-grabbing text for your video
                  </p>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium flex items-center gap-2">
                    <Type className="w-4 h-4 text-muted-foreground" />
                    Caption
                  </label>
                  <Textarea
                    value={caption}
                    onChange={(e) => setCaption(e.target.value)}
                    placeholder="Add a description or call-to-action..."
                    className="bg-background/50 min-h-[80px] resize-none"
                  />
                </div>

                <div className="flex items-center justify-between p-3 rounded-lg bg-secondary/50">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-primary" />
                    <span className="text-sm font-medium">Show Impact Score</span>
                  </div>
                  <Button
                    variant={showImpactScore ? "default" : "outline"}
                    size="sm"
                    onClick={() => setShowImpactScore(!showImpactScore)}
                    className={showImpactScore ? "bg-primary" : ""}
                  >
                    {showImpactScore ? <Check className="w-4 h-4" /> : "Off"}
                  </Button>
                </div>
              </TabsContent>

              {/* Style Tab */}
              <TabsContent value="style" className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Transition Effect</label>
                  <div className="grid grid-cols-2 gap-2">
                    {transitionStyles.map((style) => (
                      <button
                        key={style.id}
                        onClick={() => setTransition(style.id)}
                        className={`p-3 rounded-lg border text-left transition-all ${
                          transition === style.id
                            ? "border-primary bg-primary/10 shadow-glow"
                            : "border-border hover:border-primary/50"
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span className="text-lg">{style.icon}</span>
                          <div>
                            <p className="text-sm font-medium">{style.label}</p>
                            <p className="text-xs text-muted-foreground">{style.description}</p>
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">Color Theme</label>
                  <div className="grid grid-cols-3 gap-2">
                    {colorPresets.map((color) => (
                      <button
                        key={color.id}
                        onClick={() => setColorPreset(color.id)}
                        className={`p-2 rounded-lg border transition-all ${
                          colorPreset === color.id
                            ? "border-primary shadow-glow"
                            : "border-border hover:border-primary/50"
                        }`}
                      >
                        <div
                          className="h-6 rounded-md mb-1"
                          style={{
                            background: `linear-gradient(135deg, ${color.primary}, ${color.secondary})`
                          }}
                        />
                        <p className="text-xs text-center">{color.name}</p>
                      </button>
                    ))}
                  </div>
                </div>
              </TabsContent>

              {/* Output Tab */}
              <TabsContent value="output" className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Aspect Ratio</label>
                  <Select value={aspectRatio} onValueChange={setAspectRatio}>
                    <SelectTrigger className="bg-background/50">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {aspectRatios.map((ratio) => (
                        <SelectItem key={ratio.id} value={ratio.id}>
                          <div className="flex items-center gap-2">
                            <span>{ratio.label}</span>
                            <Badge variant="secondary" className="text-xs">
                              {ratio.best}
                            </Badge>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="text-sm font-medium flex items-center gap-2">
                      <Clock className="w-4 h-4 text-muted-foreground" />
                      Duration per Slide
                    </label>
                    <span className="text-sm font-mono bg-secondary px-2 py-0.5 rounded">
                      {duration[0]}s
                    </span>
                  </div>
                  <Slider
                    value={duration}
                    onValueChange={setDuration}
                    min={1}
                    max={5}
                    step={0.5}
                  />
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>Fast (1s)</span>
                    <span>Total: ~{Math.min(10, images.length * duration[0]).toFixed(1)}s</span>
                    <span>Slow (5s)</span>
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-secondary/50 space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Resolution</span>
                    <span className="font-medium">{selectedAspectRatio.width}×{selectedAspectRatio.height}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Frame Rate</span>
                    <span className="font-medium">30 FPS</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Format</span>
                    <span className="font-medium">WebM (VP9)</span>
                  </div>
                </div>
              </TabsContent>
            </Tabs>

            {/* Generate Button */}
            <div className="mt-6 space-y-3">
              {isGenerating && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Generating video...</span>
                    <span className="font-medium">{progress}%</span>
                  </div>
                  <Progress value={progress} className="h-2" />
                </div>
              )}

              <div className="flex gap-2">
                <Button
                  onClick={handleGenerateVideo}
                  disabled={images.length < 1 || !hook.trim() || isGenerating}
                  className="flex-1 h-12 bg-gradient-primary text-white hover:opacity-90 shadow-glow"
                  size="lg"
                >
                  {isGenerating ? (
                    <>
                      <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                      Generating...
                    </>
                  ) : (
                    <>
                      <Wand2 className="w-5 h-5 mr-2" />
                      Generate Video
                    </>
                  )}
                </Button>
              </div>

              {generatedVideo && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="space-y-4"
                >
                  {/* Success Banner */}
                  <div className="p-4 rounded-xl bg-gradient-to-r from-success/20 to-success/5 border border-success/30">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="w-10 h-10 rounded-full bg-success/20 flex items-center justify-center">
                        <Check className="w-5 h-5 text-success" />
                      </div>
                      <div>
                        <h4 className="font-semibold text-foreground">Video Ready!</h4>
                        <p className="text-sm text-muted-foreground">Your video has been generated successfully</p>
                      </div>
                    </div>
                    
                    {/* Video Preview */}
                    <div className="relative rounded-lg overflow-hidden bg-black mb-4">
                      <video
                        src={URL.createObjectURL(generatedVideo)}
                        controls
                        className="w-full max-h-[200px] object-contain"
                        playsInline
                      />
                    </div>

                    {/* Action Buttons */}
                    <div className="grid grid-cols-2 gap-2">
                      <Button
                        onClick={handleDownload}
                        className="h-11 bg-primary text-primary-foreground hover:bg-primary/90"
                      >
                        <Download className="w-4 h-4 mr-2" />
                        Download Video
                      </Button>
                      <Button
                        onClick={handleSaveToLibrary}
                        disabled={isSaving || savedToLibrary}
                        variant="outline"
                        className="h-11 border-success/50 hover:bg-success/10"
                      >
                        {isSaving ? (
                          <>
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            Saving...
                          </>
                        ) : savedToLibrary ? (
                          <>
                            <Check className="w-4 h-4 mr-2 text-success" />
                            Saved!
                          </>
                        ) : (
                          <>
                            <FolderPlus className="w-4 h-4 mr-2" />
                            Save to Library
                          </>
                        )}
                      </Button>
                    </div>
                    
                    {/* Format Notice */}
                    <p className="text-xs text-muted-foreground text-center">
                      Video format: WebM (compatible with all major social platforms)
                    </p>
                  </div>

                  {/* Video Stats */}
                  <div className="grid grid-cols-4 gap-2 text-center">
                    <div className="p-2 rounded-lg bg-muted/50">
                      <p className="text-xs text-muted-foreground">Duration</p>
                      <p className="font-semibold text-foreground">{Math.min(10, images.length * duration[0]).toFixed(1)}s</p>
                    </div>
                    <div className="p-2 rounded-lg bg-muted/50">
                      <p className="text-xs text-muted-foreground">Resolution</p>
                      <p className="font-semibold text-foreground">{selectedAspectRatio.width}×{selectedAspectRatio.height}</p>
                    </div>
                    <div className="p-2 rounded-lg bg-muted/50">
                      <p className="text-xs text-muted-foreground">Size</p>
                      <p className="font-semibold text-foreground">{(generatedVideo.size / 1024 / 1024).toFixed(1)} MB</p>
                    </div>
                    <div className="p-2 rounded-lg bg-muted/50">
                      <p className="text-xs text-muted-foreground">Format</p>
                      <p className="font-semibold text-foreground">WebM</p>
                    </div>
                  </div>
                </motion.div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
