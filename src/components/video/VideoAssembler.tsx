import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import type { Easing } from "framer-motion";
import {
  Video,
  Play,
  Pause,
  ChevronLeft,
  ChevronRight,
  Download,
  Plus,
  X,
  Loader2,
  Sparkles,
  Zap,
  Check,
  Save,
  Image as ImageIcon,
  ArrowLeft,
  FileText,
  Layers,
  Film,
  Share2,
  Music,
  Palette,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { generateVideo, downloadBlob } from "@/lib/video-generator";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useUserProfile } from "@/hooks/use-user-profile";
import { useSubscription } from "@/hooks/use-subscription";
import { useAIReels } from "@/hooks/use-ai-reels";
import { MediaSelectorDialog } from "@/components/media/MediaSelectorDialog";
import { VideoMusicSelector, type MusicTrack } from "./VideoMusicSelector";
import { VideoAspectRatioSelector, type AspectRatio } from "./VideoAspectRatioSelector";
import { VideoBrandingOverlay } from "./VideoBrandingOverlay";
import { VideoListingDetails, defaultListingDetails, type ListingDetails } from "./VideoListingDetails";
import { VideoSceneConfig, createScenesFromImages, type SceneConfig } from "./VideoSceneConfig";
import { VideoOpeningScene, defaultOpeningConfig, type OpeningSceneConfig } from "./VideoOpeningScene";
import { VideoEndScene, defaultEndConfig, type EndSceneConfig } from "./VideoEndScene";

const CALM_EASING: Easing = [0.16, 1, 0.3, 1] as unknown as Easing;

interface VideoAssemblerProps {
  onVideoGenerated?: (videoUrl: string) => void;
  onBack?: () => void;
}

export function VideoAssembler({ onVideoGenerated, onBack }: VideoAssemblerProps) {
  const { user } = useAuth();
  const { profile } = useUserProfile();
  const { subscription } = useSubscription();
  const tier = subscription?.tier || 'free';
  
  const { 
    generateReel, 
    isGenerating: isAIGenerating, 
    generationProgress: aiProgress,
    checkUsage,
    usage: aiUsage,
    canGenerateReel,
    getTierLabel,
    isProOrHigher
  } = useAIReels();
  
  // Step management - 8 steps like ListingAI
  const [currentStep, setCurrentStep] = useState(1);
  
  // Step 1: Listing Details
  const [listingDetails, setListingDetails] = useState<ListingDetails>(defaultListingDetails);
  
  // Step 2: Photos
  const [images, setImages] = useState<string[]>([]);
  const [showMediaSelector, setShowMediaSelector] = useState(false);
  
  // Step 3: Scenes
  const [scenes, setScenes] = useState<SceneConfig[]>([]);
  const [isGeneratingCaptions, setIsGeneratingCaptions] = useState(false);
  
  // Step 4: Opening Scene
  const [openingConfig, setOpeningConfig] = useState<OpeningSceneConfig>(defaultOpeningConfig);
  
  // Step 5: End Scene
  const [endConfig, setEndConfig] = useState<EndSceneConfig>({
    ...defaultEndConfig,
    agentName: profile?.display_name || "",
    title: profile?.title || "",
    headshotUrl: profile?.avatar_url || null,
    logoUrl: profile?.logo_url || null,
  });
  
  // Step 6: Music & Style
  const [selectedMusic, setSelectedMusic] = useState<MusicTrack | null>(null);
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>({ 
    id: "9:16", 
    label: "9:16 Vertical", 
    width: 1080, 
    height: 1920, 
    best: "Reels/TikTok" 
  });
  
  // Preview state
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentSlide, setCurrentSlide] = useState(0);
  const slideIntervalRef = useRef<NodeJS.Timeout | null>(null);
  
  // Generation state
  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [generatedVideo, setGeneratedVideo] = useState<Blob | null>(null);
  const [generatedVideoUrl, setGeneratedVideoUrl] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Check AI usage on mount
  useEffect(() => {
    if (user) {
      checkUsage();
    }
  }, [user, checkUsage]);

  // Update end config when profile loads
  useEffect(() => {
    if (profile) {
      setEndConfig(prev => ({
        ...prev,
        agentName: prev.agentName || profile.display_name || "",
        title: prev.title || profile.title || "",
        headshotUrl: prev.headshotUrl || profile.avatar_url || null,
        logoUrl: prev.logoUrl || profile.logo_url || null,
      }));
    }
  }, [profile]);

  // Sync scenes when images change
  useEffect(() => {
    if (images.length > 0 && scenes.length === 0) {
      setScenes(createScenesFromImages(images));
    }
  }, [images, scenes.length]);

  // Auto-play slideshow
  useEffect(() => {
    if (isPlaying && images.length > 1) {
      slideIntervalRef.current = setInterval(() => {
        setCurrentSlide(prev => (prev + 1) % images.length);
      }, 2000);
    }
    return () => {
      if (slideIntervalRef.current) clearInterval(slideIntervalRef.current);
    };
  }, [isPlaying, images.length]);

  const handleMediaSelect = (selected: any[]) => {
    const urls = selected.map(item => {
      if (item.file_path) {
        // Use the correct bucket name based on whether it's a starter or user media
        const bucket = item.is_starter ? 'starter-media' : 'user-media';
        const { data } = supabase.storage.from(bucket).getPublicUrl(item.file_path);
        return data.publicUrl;
      }
      return item.url || item.file_path;
    }).filter(Boolean);
    
    const newImages = [...images, ...urls].slice(0, 20);
    setImages(newImages);
    setScenes(createScenesFromImages(newImages));
    setShowMediaSelector(false);
    toast.success(`Added ${urls.length} image${urls.length > 1 ? 's' : ''}`);
  };

  const removeImage = (index: number) => {
    const newImages = images.filter((_, i) => i !== index);
    setImages(newImages);
    setScenes(createScenesFromImages(newImages));
    if (currentSlide >= newImages.length) {
      setCurrentSlide(Math.max(0, newImages.length - 1));
    }
  };

  const handleGenerateCaptions = async () => {
    if (scenes.length === 0) return;
    
    setIsGeneratingCaptions(true);
    try {
      // Prepare images for AI caption generation
      const imagesToAnalyze = scenes.map((scene, idx) => ({
        imageUrl: scene.imageUrl,
        index: idx,
      }));

      toast.info(`Analyzing ${scenes.length} photos with AI...`);

      const { data, error } = await supabase.functions.invoke('generate-scene-captions', {
        body: {
          images: imagesToAnalyze,
          listingAddress: listingDetails.address,
          listingFeatures: [
            listingDetails.bedrooms && `${listingDetails.bedrooms} beds`,
            listingDetails.bathrooms && `${listingDetails.bathrooms} baths`,
            listingDetails.sqft && `${listingDetails.sqft} sqft`,
            ...(listingDetails.features || []),
          ].filter(Boolean).join(', '),
        },
      });

      if (error) {
        console.error("Caption generation error:", error);
        throw new Error(error.message || "Failed to generate captions");
      }

      if (data?.captions && Array.isArray(data.captions)) {
        const newScenes = scenes.map((scene, idx) => ({
          ...scene,
          caption: data.captions[idx] || scene.caption || "Property Feature",
          showCaption: true,
        }));
        setScenes(newScenes);
        toast.success(`Generated ${data.captions.length} AI captions!`);
      } else {
        throw new Error("Invalid response from caption generator");
      }
    } catch (error) {
      console.error("Caption generation failed:", error);
      toast.error("Failed to generate captions. Try again.");
    } finally {
      setIsGeneratingCaptions(false);
    }
  };

  const handleGenerate = async () => {
    if (images.length < 2) {
      toast.error("Add at least 2 photos to create a video");
      return;
    }

    // Count AI mode scenes
    const aiScenes = scenes.filter(s => s.useAIMode);
    const hasAIScenes = aiScenes.length > 0;

    if (hasAIScenes && !isProOrHigher) {
      toast.error("Upgrade to Pro to use Full AI mode");
      return;
    }

    if (hasAIScenes && !canGenerateReel()) {
      toast.error(`Weekly AI video limit reached. ${getTierLabel()}`);
      return;
    }

    setIsGenerating(true);
    setProgress(0);

    try {
      if (hasAIScenes) {
        toast.info(`Generating ${aiScenes.length} AI scene(s)... This may take 1-2 minutes.`);
        
        // For now, use first AI scene for Luma generation
        const firstAIScene = scenes.find(s => s.useAIMode);
        if (firstAIScene) {
          const prompt = listingDetails.address 
            ? `Cinematic property tour of ${listingDetails.address} with smooth camera movement`
            : "Cinematic property showcase video with smooth camera movement";
          
          const videoUrl = await generateReel(firstAIScene.imageUrl, prompt);
          
          if (videoUrl) {
            setGeneratedVideoUrl(videoUrl);
            setGeneratedVideo(null);
            onVideoGenerated?.(videoUrl);
            toast.success("AI Video generated successfully!");
            setCurrentStep(8);
          }
        }
      } else {
        // Lite Mode: Browser-based Ken Burns slideshow
        const totalDuration = scenes.reduce((sum, s) => sum + s.duration, 0);
        
        const blob = await generateVideo({
          images,
          hook: openingConfig.heading || "Welcome Home",
          caption: listingDetails.address || "Property Tour",
          impactScore: Math.floor(Math.random() * 15) + 85,
          duration: totalDuration,
          width: aspectRatio.width,
          height: aspectRatio.height,
          transition: 'fade',
          onProgress: setProgress,
        });

        setGeneratedVideo(blob);
        setGeneratedVideoUrl(null);
        
        const videoUrl = URL.createObjectURL(blob);
        onVideoGenerated?.(videoUrl);
        
        toast.success("Video generated successfully!");
        setCurrentStep(8);
      }
    } catch (error) {
      console.error("Video generation failed:", error);
      toast.error("Failed to generate video. Please try again.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDownload = async () => {
    const timestamp = new Date().toISOString().slice(0, 10);
    const address = listingDetails.address?.replace(/[^a-zA-Z0-9]/g, '-').slice(0, 30) || 'property';
    
    if (generatedVideoUrl) {
      try {
        const response = await fetch(generatedVideoUrl);
        const blob = await response.blob();
        downloadBlob(blob, `${address}-video-${timestamp}.mp4`);
        toast.success("Video downloaded!");
      } catch (error) {
        console.error("Download failed:", error);
        toast.error("Failed to download video");
      }
    } else if (generatedVideo) {
      downloadBlob(generatedVideo, `${address}-video-${timestamp}.webm`);
      toast.success("Video downloaded!");
    }
  };

  const handleSaveToLibrary = async () => {
    if ((!generatedVideo && !generatedVideoUrl) || !user) return;
    
    setIsSaving(true);
    try {
      const timestamp = Date.now();
      const address = listingDetails.address?.replace(/[^a-zA-Z0-9]/g, '-').slice(0, 30) || 'property';
      
      if (generatedVideoUrl) {
        const response = await fetch(generatedVideoUrl);
        const blob = await response.blob();
        const filePath = `${user.id}/videos/${address}-${timestamp}.mp4`;
        
        const { error: uploadError } = await supabase.storage
          .from('user-media')
          .upload(filePath, blob, { contentType: 'video/mp4' });

        if (uploadError) throw uploadError;

        const { error: dbError } = await supabase
          .from('media_library')
          .insert({
            user_id: user.id,
            file_name: `${listingDetails.address || 'Property Video'} - ${new Date().toLocaleDateString()}`,
            file_path: filePath,
            file_type: 'video',
            mime_type: 'video/mp4',
            file_size: blob.size,
            property_address: listingDetails.address || null,
            tags: ['generated', 'video', 'ai', 'listing'],
          });

        if (dbError) throw dbError;
      } else if (generatedVideo) {
        const filePath = `${user.id}/videos/${address}-${timestamp}.webm`;
        
        const { error: uploadError } = await supabase.storage
          .from('user-media')
          .upload(filePath, generatedVideo, { contentType: 'video/webm' });

        if (uploadError) throw uploadError;

        const { error: dbError } = await supabase
          .from('media_library')
          .insert({
            user_id: user.id,
            file_name: `${listingDetails.address || 'Property Video'} - ${new Date().toLocaleDateString()}`,
            file_path: filePath,
            file_type: 'video',
            mime_type: 'video/webm',
            file_size: generatedVideo.size,
            property_address: listingDetails.address || null,
            tags: ['generated', 'video', 'slideshow', 'listing'],
          });

        if (dbError) throw dbError;
      }

      toast.success("Saved to Media Library!");
    } catch (error) {
      console.error("Failed to save:", error);
      toast.error("Failed to save video");
    } finally {
      setIsSaving(false);
    }
  };

  // 8-step workflow matching ListingAI
  const steps = [
    { num: 1, label: "Details", icon: FileText },
    { num: 2, label: "Photos", icon: ImageIcon },
    { num: 3, label: "Scenes", icon: Layers },
    { num: 4, label: "Opening", icon: Play },
    { num: 5, label: "End", icon: Share2 },
    { num: 6, label: "Style", icon: Palette },
    { num: 7, label: "Generate", icon: Video },
    { num: 8, label: "Export", icon: Download },
  ];

  const canProceed = () => {
    switch (currentStep) {
      case 1: return true; // Details are optional
      case 2: return images.length >= 2;
      case 3: return scenes.length >= 2;
      case 4: return true; // Opening config has defaults
      case 5: return true; // End config has defaults
      case 6: return true; // Style has defaults
      case 7: return generatedVideo !== null || generatedVideoUrl !== null;
      default: return true;
    }
  };

  const isCurrentlyGenerating = isGenerating || isAIGenerating;
  const currentProgress = isAIGenerating ? aiProgress : progress;

  // Calculate AI credits needed
  const aiCreditsNeeded = scenes.filter(s => s.useAIMode).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={onBack || (() => window.history.back())}
            className="shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div>
            <h1 className="text-3xl font-serif font-medium text-foreground tracking-tight">
              Create Video
            </h1>
            <p className="text-muted-foreground mt-1">
              Transform your listing photos into professional property videos
            </p>
          </div>
        </div>
        
        {/* AI Credits Badge */}
        {aiCreditsNeeded > 0 && (
          <Badge variant="secondary" className="gap-2">
            <Sparkles className="w-3 h-3" />
            {aiCreditsNeeded} AI Credit{aiCreditsNeeded > 1 ? 's' : ''} needed
          </Badge>
        )}
      </div>

      {/* Step Indicator - Scrollable on mobile */}
      <div className="overflow-x-auto pb-2 -mx-4 px-4">
        <div className="flex items-center gap-1 min-w-max">
          {steps.map((step, idx) => (
            <div key={step.num} className="flex items-center">
              <motion.button
                onClick={() => step.num <= currentStep && setCurrentStep(step.num)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full transition-all text-sm ${
                  currentStep === step.num
                    ? 'bg-primary text-primary-foreground'
                    : currentStep > step.num
                    ? 'bg-primary/20 text-primary cursor-pointer'
                    : 'bg-muted text-muted-foreground'
                }`}
                whileHover={step.num <= currentStep ? { scale: 1.02 } : {}}
                whileTap={step.num <= currentStep ? { scale: 0.98 } : {}}
              >
                {currentStep > step.num ? (
                  <Check className="w-3 h-3" />
                ) : (
                  <step.icon className="w-3 h-3" />
                )}
                <span className="hidden sm:inline font-medium">{step.label}</span>
              </motion.button>
              {idx < steps.length - 1 && (
                <div className={`w-4 h-0.5 mx-0.5 ${currentStep > step.num ? 'bg-primary' : 'bg-muted'}`} />
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Main Content Area */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Left: Preview */}
        <Card className="overflow-hidden bg-card/50 backdrop-blur">
          <CardContent className="p-0">
            <div 
              className="relative bg-black flex items-center justify-center"
              style={{ aspectRatio: `${aspectRatio.width}/${aspectRatio.height}`, maxHeight: '500px' }}
            >
              {images.length > 0 ? (
                <AnimatePresence mode="wait">
                  <motion.img
                    key={currentSlide}
                    src={images[currentSlide]}
                    alt={`Slide ${currentSlide + 1}`}
                    className="absolute inset-0 w-full h-full object-cover"
                    initial={{ opacity: 0, scale: 1.05 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ duration: 0.5, ease: CALM_EASING }}
                  />
                </AnimatePresence>
              ) : (
                <div className="text-center text-white/60 p-8">
                  <ImageIcon className="w-12 h-12 mx-auto mb-3 opacity-50" />
                  <p>Add photos to preview your video</p>
                </div>
              )}

              {/* Branding Overlay Preview */}
              {images.length > 0 && (endConfig.logoUrl || endConfig.agentName) && (
                <VideoBrandingOverlay 
                  logoUrl={endConfig.logoUrl}
                  agentName={endConfig.agentName}
                />
              )}

              {/* Scene AI Mode Badge */}
              {images.length > 0 && scenes[currentSlide] && (
                <div className="absolute top-4 left-4">
                  <Badge variant={scenes[currentSlide].useAIMode ? "default" : "secondary"}>
                    {scenes[currentSlide].useAIMode ? (
                      <><Sparkles className="w-3 h-3 mr-1" /> Full AI</>
                    ) : (
                      <><Zap className="w-3 h-3 mr-1" /> AI Lite</>
                    )}
                  </Badge>
                </div>
              )}

              {/* Playback Controls */}
              {images.length > 1 && (
                <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2 bg-black/60 backdrop-blur-sm rounded-full px-3 py-2">
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-8 w-8 text-white hover:bg-white/20"
                    onClick={() => setCurrentSlide(prev => (prev - 1 + images.length) % images.length)}
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-8 w-8 text-white hover:bg-white/20"
                    onClick={() => setIsPlaying(!isPlaying)}
                  >
                    {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-8 w-8 text-white hover:bg-white/20"
                    onClick={() => setCurrentSlide(prev => (prev + 1) % images.length)}
                  >
                    <ChevronRight className="w-4 h-4" />
                  </Button>
                  <span className="text-white text-xs px-2">
                    {currentSlide + 1} / {images.length}
                  </span>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Right: Step Content */}
        <Card className="bg-card/50 backdrop-blur">
          <CardContent className="p-6">
            <AnimatePresence mode="wait">
              {/* Step 1: Listing Details */}
              {currentStep === 1 && (
                <motion.div
                  key="step1"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.3, ease: CALM_EASING }}
                >
                  <VideoListingDetails
                    details={listingDetails}
                    onChange={setListingDetails}
                  />
                </motion.div>
              )}

              {/* Step 2: Upload Photos */}
              {currentStep === 2 && (
                <motion.div
                  key="step2"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.3, ease: CALM_EASING }}
                  className="space-y-4"
                >
                  <div>
                    <h3 className="text-lg font-semibold mb-2">Upload Photos</h3>
                    <p className="text-sm text-muted-foreground">
                      Select 3-15 high-quality images. We recommend starting with exterior shots.
                    </p>
                  </div>

                  {/* Image Grid */}
                  <div className="grid grid-cols-4 gap-2 max-h-64 overflow-y-auto">
                    {images.map((img, idx) => (
                      <motion.div
                        key={`${img}-${idx}`}
                        className="relative group aspect-square rounded-lg overflow-hidden bg-muted"
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: idx * 0.05 }}
                      >
                        <img src={img} alt="" className="w-full h-full object-cover" />
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                          <button
                            onClick={() => removeImage(idx)}
                            className="p-1.5 bg-red-500/80 rounded hover:bg-red-500"
                          >
                            <X className="w-3 h-3 text-white" />
                          </button>
                        </div>
                        <div className="absolute top-1 left-1 bg-black/60 text-white text-xs px-1.5 py-0.5 rounded">
                          {idx + 1}
                        </div>
                      </motion.div>
                    ))}
                    
                    {/* Add Button */}
                    <motion.button
                      onClick={() => setShowMediaSelector(true)}
                      className="aspect-square rounded-lg border-2 border-dashed border-muted-foreground/30 hover:border-primary/50 hover:bg-primary/5 transition-all flex flex-col items-center justify-center gap-1"
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                    >
                      <Plus className="w-5 h-5 text-muted-foreground" />
                      <span className="text-xs text-muted-foreground">Add</span>
                    </motion.button>
                  </div>

                  {images.length < 2 && (
                    <p className="text-sm text-amber-600 flex items-center gap-2">
                      <ImageIcon className="w-4 h-4" />
                      Add at least 2 photos to continue
                    </p>
                  )}
                </motion.div>
              )}

              {/* Step 3: Configure Scenes */}
              {currentStep === 3 && (
                <motion.div
                  key="step3"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.3, ease: CALM_EASING }}
                  className="max-h-[60vh] overflow-y-auto pr-2"
                >
                  <VideoSceneConfig
                    scenes={scenes}
                    onScenesChange={setScenes}
                    onGenerateCaptions={handleGenerateCaptions}
                    isGeneratingCaptions={isGeneratingCaptions}
                  />
                </motion.div>
              )}

              {/* Step 4: Opening Scene */}
              {currentStep === 4 && (
                <motion.div
                  key="step4"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.3, ease: CALM_EASING }}
                  className="max-h-[60vh] overflow-y-auto pr-2"
                >
                  <VideoOpeningScene
                    config={openingConfig}
                    listingDetails={listingDetails}
                    onChange={setOpeningConfig}
                  />
                </motion.div>
              )}

              {/* Step 5: End Scene */}
              {currentStep === 5 && (
                <motion.div
                  key="step5"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.3, ease: CALM_EASING }}
                  className="max-h-[60vh] overflow-y-auto pr-2"
                >
                  <VideoEndScene
                    config={endConfig}
                    onChange={setEndConfig}
                    profileHeadshot={profile?.avatar_url}
                    profileLogo={profile?.logo_url}
                    profileName={profile?.display_name}
                    profileTitle={profile?.title}
                  />
                </motion.div>
              )}

              {/* Step 6: Music & Style */}
              {currentStep === 6 && (
                <motion.div
                  key="step6"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.3, ease: CALM_EASING }}
                  className="space-y-6 max-h-[60vh] overflow-y-auto pr-2"
                >
                  <div>
                    <h3 className="text-lg font-semibold mb-2">Style & Music</h3>
                    <p className="text-sm text-muted-foreground">
                      Choose aspect ratio and background music
                    </p>
                  </div>

                  <VideoAspectRatioSelector
                    selected={aspectRatio}
                    onSelect={setAspectRatio}
                  />

                  <VideoMusicSelector
                    selected={selectedMusic}
                    onSelect={setSelectedMusic}
                  />
                </motion.div>
              )}

              {/* Step 7: Generate */}
              {currentStep === 7 && (
                <motion.div
                  key="step7"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.3, ease: CALM_EASING }}
                  className="space-y-6"
                >
                  <div>
                    <h3 className="text-lg font-semibold mb-2">Generate Video</h3>
                    <p className="text-sm text-muted-foreground">
                      Review your settings and create your video
                    </p>
                  </div>

                  {/* Summary */}
                  <div className="space-y-3 p-4 bg-muted/50 rounded-xl">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Photos</span>
                      <span className="font-medium">{images.length}</span>
                    </div>
                    {listingDetails.address && (
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Property</span>
                        <span className="font-medium truncate max-w-[200px]">{listingDetails.address}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Aspect Ratio</span>
                      <span className="font-medium">{aspectRatio.label}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Music</span>
                      <span className="font-medium">{selectedMusic?.name || 'None'}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">AI Scenes</span>
                      <Badge variant={aiCreditsNeeded > 0 ? "default" : "secondary"}>
                        {aiCreditsNeeded > 0 ? `${aiCreditsNeeded} Full AI` : 'All Lite (Free)'}
                      </Badge>
                    </div>
                  </div>

                  {/* AI Usage Info */}
                  {aiCreditsNeeded > 0 && aiUsage && (
                    <div className="flex items-center gap-2 p-3 bg-primary/5 border border-primary/20 rounded-lg">
                      <Sparkles className="w-4 h-4 text-primary" />
                      <span className="text-sm">{getTierLabel()}</span>
                    </div>
                  )}

                  {/* Tier Warning */}
                  {aiCreditsNeeded > 0 && !isProOrHigher && (
                    <div className="flex items-center gap-2 p-3 bg-amber-500/10 border border-amber-500/20 rounded-lg">
                      <Zap className="w-4 h-4 text-amber-500" />
                      <span className="text-sm text-amber-600">
                        Upgrade to Pro to use Full AI scenes
                      </span>
                    </div>
                  )}

                  {isCurrentlyGenerating ? (
                    <div className="space-y-4">
                      <div className="flex items-center gap-3">
                        <Loader2 className="w-5 h-5 animate-spin text-primary" />
                        <span className="font-medium">
                          {aiCreditsNeeded > 0 ? 'AI is creating motion effects...' : 'Creating your video...'}
                        </span>
                      </div>
                      <Progress value={currentProgress} className="h-2" />
                      <p className="text-sm text-muted-foreground text-center">
                        {currentProgress}% complete
                      </p>
                    </div>
                  ) : (generatedVideo || generatedVideoUrl) ? (
                    <div className="text-center space-y-4">
                      <div className="w-16 h-16 mx-auto bg-green-500/10 rounded-full flex items-center justify-center">
                        <Check className="w-8 h-8 text-green-500" />
                      </div>
                      <p className="font-medium text-green-600">Video Ready!</p>
                      <Button onClick={() => setCurrentStep(8)} className="w-full">
                        Continue to Export
                      </Button>
                    </div>
                  ) : (
                    <Button
                      onClick={handleGenerate}
                      className="w-full h-14 text-lg gap-3"
                      size="lg"
                      disabled={aiCreditsNeeded > 0 && (!isProOrHigher || !canGenerateReel())}
                    >
                      <Video className="w-5 h-5" />
                      Generate Video
                      {aiCreditsNeeded > 0 && (
                        <Badge variant="secondary" className="ml-2">
                          {aiCreditsNeeded} Credit{aiCreditsNeeded > 1 ? 's' : ''}
                        </Badge>
                      )}
                    </Button>
                  )}
                </motion.div>
              )}

              {/* Step 8: Export */}
              {currentStep === 8 && (
                <motion.div
                  key="step8"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.3, ease: CALM_EASING }}
                  className="space-y-6"
                >
                  <div>
                    <h3 className="text-lg font-semibold mb-2">Review & Share</h3>
                    <p className="text-sm text-muted-foreground">
                      Download or save to your library for posting
                    </p>
                  </div>

                  <div className="grid gap-3">
                    <Button
                      onClick={handleDownload}
                      variant="default"
                      className="h-14 text-base gap-3"
                    >
                      <Download className="w-5 h-5" />
                      Download Video
                    </Button>
                    
                    <Button
                      onClick={handleSaveToLibrary}
                      variant="outline"
                      className="h-14 text-base gap-3"
                      disabled={isSaving}
                    >
                      {isSaving ? (
                        <Loader2 className="w-5 h-5 animate-spin" />
                      ) : (
                        <Save className="w-5 h-5" />
                      )}
                      Save to Media Library
                    </Button>
                  </div>

                  <div className="pt-4 border-t">
                    <p className="text-xs text-muted-foreground text-center mb-4">
                      Make unlimited edits — credits are only used for new AI animations
                    </p>
                    <Button
                      variant="ghost"
                      className="w-full"
                      onClick={() => {
                        setGeneratedVideo(null);
                        setGeneratedVideoUrl(null);
                        setCurrentStep(1);
                        setImages([]);
                        setScenes([]);
                        setListingDetails(defaultListingDetails);
                      }}
                    >
                      Create Another Video
                    </Button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Navigation Buttons */}
            <div className="flex justify-between mt-8 pt-4 border-t border-border">
              <Button
                variant="ghost"
                onClick={() => setCurrentStep(prev => Math.max(1, prev - 1))}
                disabled={currentStep === 1}
              >
                <ChevronLeft className="w-4 h-4 mr-2" />
                Back
              </Button>
              
              {currentStep < 7 && (
                <Button
                  onClick={() => setCurrentStep(prev => prev + 1)}
                  disabled={!canProceed()}
                >
                  Continue
                  <ChevronRight className="w-4 h-4 ml-2" />
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Media Selector Dialog */}
      <MediaSelectorDialog
        open={showMediaSelector}
        onOpenChange={setShowMediaSelector}
        onSelect={handleMediaSelect}
        maxSelection={20 - images.length}
        filterType="image"
      />
    </div>
  );
}
