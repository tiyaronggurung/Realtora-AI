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
  Check,
  Save,
  Image as ImageIcon,
  ArrowLeft,
  FileText,
  Clock,
  Palette,
  GripVertical,
  RefreshCw,
  Trash2,
  FileVideo,
  Copy,
  Package,
  UserPlus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { 
  generateVideo, 
  downloadBlob, 
  type MotionMode, 
  type MotionIntensity, 
  type OverlayPosition, 
  type EndCardTemplate 
} from "@/lib/video-generator";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useUserProfile } from "@/hooks/use-user-profile";
import { MediaSelectorDialog } from "@/components/media/MediaSelectorDialog";
import { VideoAspectRatioSelector, type AspectRatio } from "./VideoAspectRatioSelector";
import { VideoBrandingOverlay } from "./VideoBrandingOverlay";
import { VideoListingDetails, defaultListingDetails, type ListingDetails } from "./VideoListingDetails";
import { VideoEndScene, defaultEndConfig, type EndSceneConfig } from "./VideoEndScene";
import { CoverImageSelector } from "./CoverImageSelector";
import { EndCardTemplates, END_CARD_TEMPLATE_OPTIONS } from "./EndCardTemplates";
import { 
  useVideoConversion, 
  ExportPreset, 
  EXPORT_PRESETS, 
  getDefaultPreset, 
  getPresetsForAspectRatio 
} from "@/hooks/use-video-conversion";
import { usePublishKit, type CoverSource } from "@/hooks/use-publish-kit";
import { useVideoLiteDefaults } from "@/hooks/use-video-lite-defaults";
import { useVideoLiteDraft } from "@/hooks/use-video-lite-draft";
import { useVideoLeads } from "@/hooks/use-video-leads";
import { cn } from "@/lib/utils";

const CALM_EASING: Easing = [0.16, 1, 0.3, 1] as unknown as Easing;

interface SlideshowVideoCreatorProps {
  onVideoGenerated?: (videoUrl: string) => void;
  onBack?: () => void;
}

// 5-step flow: Details → Photos → Timing/Style → Branding → Generate/Export
const STEPS = [
  { num: 1, label: "Details", icon: FileText, desc: "Property basics" },
  { num: 2, label: "Photos", icon: ImageIcon, desc: "Select & reorder" },
  { num: 3, label: "Timing", icon: Clock, desc: "Duration & style" },
  { num: 4, label: "Branding", icon: Palette, desc: "End card" },
  { num: 5, label: "Export", icon: Download, desc: "Generate & save" },
];

const ASPECT_RATIOS: AspectRatio[] = [
  { id: "9:16", label: "9:16 Vertical", width: 1080, height: 1920, best: "Reels/TikTok" },
  { id: "1:1", label: "1:1 Square", width: 1080, height: 1080, best: "Instagram" },
  { id: "16:9", label: "16:9 Landscape", width: 1920, height: 1080, best: "YouTube" },
];

const TRANSITIONS = [
  { id: "fade", label: "Fade", desc: "Smooth crossfade" },
  { id: "slide", label: "Slide", desc: "Slide in from right" },
  { id: "zoom", label: "Zoom", desc: "Zoom transition" },
];

const MOTION_MODES = [
  { 
    id: "flat" as MotionMode, 
    label: "Standard", 
    desc: "Classic Ken Burns zoom & pan",
    icon: "📷"
  },
  { 
    id: "perspective" as MotionMode, 
    label: "Cinematic", 
    desc: "3D depth with corner motion",
    icon: "🎬"
  },
];

const MOTION_INTENSITIES = [
  { id: "low" as MotionIntensity, label: "Subtle", multiplier: "0.6×" },
  { id: "medium" as MotionIntensity, label: "Medium", multiplier: "1.0×" },
  { id: "high" as MotionIntensity, label: "Dramatic", multiplier: "1.4×" },
];

const LOGO_POSITIONS: { id: OverlayPosition; label: string }[] = [
  { id: "tl", label: "Top Left" },
  { id: "tr", label: "Top Right" },
  { id: "bl", label: "Bottom Left" },
  { id: "br", label: "Bottom Right" },
];

const BADGE_POSITIONS: { id: 'bl' | 'br'; label: string }[] = [
  { id: "bl", label: "Bottom Left" },
  { id: "br", label: "Bottom Right" },
];

// Legacy constant - now using EndCardTemplates component
const END_CARD_TEMPLATES_LEGACY: { id: EndCardTemplate; label: string; desc: string }[] = [
  { id: "minimal", label: "Minimal", desc: "Clean white background" },
  { id: "modern", label: "Modern", desc: "Dark gradient with purple accents" },
  { id: "luxury", label: "Luxury", desc: "Black with gold accents" },
];

export function SlideshowVideoCreator({ onVideoGenerated, onBack }: SlideshowVideoCreatorProps) {
  const { user } = useAuth();
  const { profile } = useUserProfile();

  // Video Lite Defaults
  const { 
    defaults, 
    hasLoaded: defaultsLoaded, 
    saveDefaults, 
    isSaving: isSavingDefaults 
  } = useVideoLiteDefaults();
  const [defaultsApplied, setDefaultsApplied] = useState(false);

  // Auto-save draft hook
  const { draft, hasLoaded: draftLoaded, hasDraft, saveDraft, clearDraft } = useVideoLiteDraft();
  const [draftRestored, setDraftRestored] = useState(false);
  const [showDraftBanner, setShowDraftBanner] = useState(false);

  // Step management - 5 steps
  const [currentStep, setCurrentStep] = useState(1);

  // Step 1: Details (optional)
  const [listingDetails, setListingDetails] = useState<ListingDetails>(defaultListingDetails);

  // Step 2: Photos
  const [images, setImages] = useState<string[]>([]);
  const [showMediaSelector, setShowMediaSelector] = useState(false);

  // Step 3: Timing & Style
  const [slideDuration, setSlideDuration] = useState(2.5); // seconds per slide
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>(ASPECT_RATIOS[0]);
  const [transition, setTransition] = useState("fade");
  const [motionMode, setMotionMode] = useState<MotionMode>("flat");
  const [motionIntensity, setMotionIntensity] = useState<MotionIntensity>("medium");
  const [reduceMotion, setReduceMotion] = useState(false);
  const [roundedCorners, setRoundedCorners] = useState(true);
  const [blurBackground, setBlurBackground] = useState(true);

  // Step 4: Branding
  const [showEndCard, setShowEndCard] = useState(true);
  const [endCardTemplate, setEndCardTemplate] = useState<EndCardTemplate>("modern");
  const [showLogoOverlay, setShowLogoOverlay] = useState(true);
  const [logoPosition, setLogoPosition] = useState<OverlayPosition>("tr");
  const [showAgentBadge, setShowAgentBadge] = useState(false);
  const [badgePosition, setBadgePosition] = useState<'bl' | 'br'>("br");
  const [endConfig, setEndConfig] = useState<EndSceneConfig>({
    ...defaultEndConfig,
    agentName: profile?.display_name || "",
    title: profile?.title || "",
    headshotUrl: profile?.avatar_url || null,
    logoUrl: profile?.logo_url || null,
  });

  // Preview state
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentSlide, setCurrentSlide] = useState(0);
  const slideIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Generation state
  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [generatedVideo, setGeneratedVideo] = useState<Blob | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Export preset state (derived from aspect ratio)
  const availablePresets = getPresetsForAspectRatio(aspectRatio.id);
  const [selectedPreset, setSelectedPreset] = useState<ExportPreset>(getDefaultPreset(aspectRatio.id));

  // Cover image selection for Publish Kit
  const [coverSource, setCoverSource] = useState<CoverSource>('middle');

  // Restore draft on load (before defaults)
  useEffect(() => {
    if (draftLoaded && hasDraft && draft && !draftRestored) {
      // Restore draft state
      if (draft.listingDetails) {
        setListingDetails(prev => ({ ...prev, ...draft.listingDetails }));
      }
      if (draft.images?.length > 0) {
        setImages(draft.images);
      }
      if (draft.currentStep) {
        setCurrentStep(draft.currentStep);
      }
      if (draft.slideDuration) setSlideDuration(draft.slideDuration);
      if (draft.aspectRatio) {
        const match = ASPECT_RATIOS.find(r => r.id === draft.aspectRatio);
        if (match) setAspectRatio(match);
      }
      if (draft.transition) setTransition(draft.transition);
      if (draft.motionMode) setMotionMode(draft.motionMode as MotionMode);
      if (draft.motionIntensity) setMotionIntensity(draft.motionIntensity as MotionIntensity);
      if (typeof draft.reduceMotion === 'boolean') setReduceMotion(draft.reduceMotion);
      if (typeof draft.roundedCorners === 'boolean') setRoundedCorners(draft.roundedCorners);
      if (typeof draft.blurBackground === 'boolean') setBlurBackground(draft.blurBackground);
      if (typeof draft.showEndCard === 'boolean') setShowEndCard(draft.showEndCard);
      if (draft.endCardTemplate) setEndCardTemplate(draft.endCardTemplate as EndCardTemplate);
      if (typeof draft.showLogoOverlay === 'boolean') setShowLogoOverlay(draft.showLogoOverlay);
      if (draft.logoPosition) setLogoPosition(draft.logoPosition as OverlayPosition);
      if (typeof draft.showAgentBadge === 'boolean') setShowAgentBadge(draft.showAgentBadge);
      if (draft.badgePosition) setBadgePosition(draft.badgePosition as 'bl' | 'br');
      if (draft.endConfig) setEndConfig(prev => ({ ...prev, ...draft.endConfig }));
      if (draft.selectedPreset) setSelectedPreset(draft.selectedPreset as ExportPreset);
      if (draft.coverSource) setCoverSource(draft.coverSource as CoverSource);
      
      setDraftRestored(true);
      setShowDraftBanner(true);
    } else if (draftLoaded && !hasDraft) {
      setDraftRestored(true); // No draft to restore
    }
  }, [draftLoaded, hasDraft, draft, draftRestored]);

  // Auto-save draft whenever state changes
  useEffect(() => {
    if (!draftRestored) return; // Don't save until we've loaded
    
    saveDraft({
      listingDetails: {
        address: listingDetails.address,
        price: listingDetails.price,
        bedrooms: listingDetails.bedrooms,
        bathrooms: listingDetails.bathrooms,
        sqft: listingDetails.sqft,
        description: listingDetails.features,
      },
      images,
      currentStep,
      slideDuration,
      aspectRatio: aspectRatio.id,
      transition,
      motionMode,
      motionIntensity,
      reduceMotion,
      roundedCorners,
      blurBackground,
      showEndCard,
      endCardTemplate,
      showLogoOverlay,
      logoPosition,
      showAgentBadge,
      badgePosition,
      endConfig: {
        agentName: endConfig.agentName,
        title: endConfig.title,
        phone: endConfig.phone,
        email: endConfig.email,
        brokerage: endConfig.brokerage,
        headshotUrl: endConfig.headshotUrl,
        logoUrl: endConfig.logoUrl,
        callToAction: endConfig.callToAction,
        ctaUrl: endConfig.ctaUrl,
      },
      selectedPreset,
      coverSource,
    });
  }, [
    draftRestored,
    listingDetails,
    images,
    currentStep,
    slideDuration,
    aspectRatio.id,
    transition,
    motionMode,
    motionIntensity,
    reduceMotion,
    roundedCorners,
    blurBackground,
    showEndCard,
    endCardTemplate,
    showLogoOverlay,
    logoPosition,
    showAgentBadge,
    badgePosition,
    endConfig,
    selectedPreset,
    coverSource,
    saveDraft,
  ]);

  // Apply defaults on initial load (only once)
  useEffect(() => {
    if (defaultsLoaded && !defaultsApplied) {
      // Apply saved defaults
      const aspectRatioMatch = ASPECT_RATIOS.find(r => r.id === defaults.aspectRatio);
      if (aspectRatioMatch) setAspectRatio(aspectRatioMatch);
      
      setSlideDuration(defaults.slideDuration);
      setTransition(defaults.transition);
      setReduceMotion(defaults.reduceMotion);
      setBlurBackground(defaults.blurBackground);
      setRoundedCorners(defaults.roundedCorners);
      setShowLogoOverlay(defaults.logoOverlay);
      setShowAgentBadge(defaults.agentBadge);
      setEndCardTemplate(defaults.endCardTemplate as EndCardTemplate);
      setSelectedPreset(defaults.exportPreset as ExportPreset);
      setCoverSource(defaults.coverSource as CoverSource);
      
      // Map position strings
      const positionMap: Record<string, OverlayPosition> = {
        'top-left': 'tl', 'top-right': 'tr', 'bottom-left': 'bl', 'bottom-right': 'br'
      };
      if (positionMap[defaults.logoPosition]) {
        setLogoPosition(positionMap[defaults.logoPosition]);
      }
      if (defaults.agentBadgePosition === 'bottom-left' || defaults.agentBadgePosition === 'bottom-right') {
        setBadgePosition(defaults.agentBadgePosition === 'bottom-left' ? 'bl' : 'br');
      }
      
      setDefaultsApplied(true);
    }
  }, [defaultsLoaded, defaultsApplied, defaults]);

  // Save current settings as defaults
  const handleSaveAsDefaults = () => {
    const positionMap: Record<OverlayPosition, string> = {
      'tl': 'top-left', 'tr': 'top-right', 'bl': 'bottom-left', 'br': 'bottom-right'
    };
    
    saveDefaults({
      aspectRatio: aspectRatio.id as '9:16' | '1:1' | '16:9',
      slideDuration,
      transition: transition as 'fade' | 'slide' | 'zoom' | 'none',
      motionMode: motionMode === 'flat' ? 'ken-burns' : 'none',
      intensity: motionIntensity as 'subtle' | 'medium' | 'dramatic',
      reduceMotion,
      blurBackground,
      roundedCorners,
      logoOverlay: showLogoOverlay,
      logoPosition: positionMap[logoPosition] as any,
      agentBadge: showAgentBadge,
      agentBadgePosition: badgePosition === 'bl' ? 'bottom-left' : 'bottom-right',
      endCardTemplate,
      exportPreset: selectedPreset,
      coverSource: coverSource as 'first' | 'best' | 'last' | 'endcard',
    });
  };

  // Reset to saved defaults
  const handleResetToDefaults = () => {
    setDefaultsApplied(false);
  };

  // Update preset when aspect ratio changes
  useEffect(() => {
    const newPresets = getPresetsForAspectRatio(aspectRatio.id);
    if (!newPresets.includes(selectedPreset)) {
      setSelectedPreset(getDefaultPreset(aspectRatio.id));
    }
  }, [aspectRatio.id, selectedPreset]);

  // MP4 Conversion hook
  const {
    status: conversionStatus,
    progress: conversionProgress,
    mp4Url,
    filename: mp4Filename,
    error: conversionError,
    mediaSaveError,
    isConverting,
    isComplete: isMp4Ready,
    isFailed: conversionFailed,
    isTimeout: conversionTimeout,
    startConversion,
    retry: retryConversion,
    reset: resetConversion,
    manualRefresh,
    retrySaveToLibrary,
    downloadMp4,
    copyFilename,
  } = useVideoConversion({
    onComplete: (url, filename) => {
      toast.success(`MP4 ready: ${filename}`);
    },
    onError: (err) => {
      toast.error(`Conversion failed: ${err}`);
    },
  });

  // Publish Kit hook
  const {
    generateKit,
    isGenerating: isGeneratingKit,
    progress: kitProgress,
  } = usePublishKit();

  // Lead generation hook
  const { createLeadPage, logLeadEvent } = useVideoLeads();
  const [leadPageUrl, setLeadPageUrl] = useState<string | null>(null);
  const [isCreatingLeadPage, setIsCreatingLeadPage] = useState(false);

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

  // Auto-play slideshow
  useEffect(() => {
    if (isPlaying && images.length > 1) {
      slideIntervalRef.current = setInterval(() => {
        setCurrentSlide(prev => (prev + 1) % images.length);
      }, slideDuration * 1000);
    }
    return () => {
      if (slideIntervalRef.current) clearInterval(slideIntervalRef.current);
    };
  }, [isPlaying, images.length, slideDuration]);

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

    const newImages = [...images, ...urls].slice(0, 25); // Max 25 images
    setImages(newImages);
    setShowMediaSelector(false);
    toast.success(`Added ${urls.length} image${urls.length > 1 ? 's' : ''}`);
  };

  const removeImage = (index: number) => {
    const newImages = images.filter((_, i) => i !== index);
    setImages(newImages);
    if (currentSlide >= newImages.length) {
      setCurrentSlide(Math.max(0, newImages.length - 1));
    }
  };

  const moveImage = (from: number, to: number) => {
    if (to < 0 || to >= images.length) return;
    const newImages = [...images];
    const [moved] = newImages.splice(from, 1);
    newImages.splice(to, 0, moved);
    setImages(newImages);
  };

  const handleGenerate = async () => {
    if (images.length < 4) {
      toast.error("Add at least 4 photos to create a video");
      return;
    }

    setIsGenerating(true);
    setProgress(0);

    try {
      const totalDuration = images.length * slideDuration;

      const blob = await generateVideo({
        images,
        hook: listingDetails.address || "Property Tour",
        caption: listingDetails.price 
          ? `${listingDetails.price} | ${listingDetails.bedrooms || '—'} bed | ${listingDetails.bathrooms || '—'} bath`
          : "Your Dream Home Awaits",
        impactScore: Math.floor(Math.random() * 15) + 85,
        duration: totalDuration,
        width: aspectRatio.width,
        height: aspectRatio.height,
        transition: transition as any,
        motionMode,
        motionIntensity,
        reduceMotion,
        roundedCorners,
        cornerRadius: 24,
        blurBackground,
        branding: {
          showLogo: showLogoOverlay,
          logoUrl: profile?.logo_url,
          logoPosition,
          showAgentBadge,
          agentName: profile?.display_name,
          agentPhone: endConfig.phone,
          agentEmail: endConfig.email,
          badgePosition,
        },
        endCard: showEndCard ? {
          enabled: true,
          template: endCardTemplate,
          agentName: endConfig.agentName,
          title: endConfig.title,
          phone: endConfig.phone,
          email: endConfig.email,
          logoUrl: endConfig.logoUrl,
          headshotUrl: endConfig.headshotUrl,
          ctaText: "Schedule a Tour",
        } : undefined,
        onProgress: setProgress,
      });

      setGeneratedVideo(blob);
      const videoUrl = URL.createObjectURL(blob);
      onVideoGenerated?.(videoUrl);
      clearDraft(); // Clear draft after successful generation
      toast.success("Video generated successfully!");
    } catch (error) {
      console.error("Video generation failed:", error);
      toast.error("Failed to generate video. Please try again.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDownload = () => {
    if (!generatedVideo) return;
    const timestamp = new Date().toISOString().slice(0, 10);
    const address = listingDetails.address?.replace(/[^a-zA-Z0-9]/g, '-').slice(0, 30) || 'property';
    downloadBlob(generatedVideo, `${address}-video-${timestamp}.webm`);
    toast.success("Video downloaded!");
  };

  const handleSaveToLibrary = async () => {
    if (!generatedVideo || !user) return;

    setIsSaving(true);
    try {
      const timestamp = Date.now();
      const address = listingDetails.address?.replace(/[^a-zA-Z0-9]/g, '-').slice(0, 30) || 'property';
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
      toast.success("Saved to Media Library!");
    } catch (error) {
      console.error("Failed to save:", error);
      toast.error("Failed to save video");
    } finally {
      setIsSaving(false);
    }
  };

  const canProceed = () => {
    switch (currentStep) {
      case 1: return true; // Details are optional
      case 2: return images.length >= 4;
      case 3: return true; // Timing has defaults
      case 4: return true; // Branding has defaults
      default: return true;
    }
  };

  const estimatedDuration = images.length * slideDuration;

  // Start Fresh - reset all state to initial values
  const handleStartFresh = () => {
    clearDraft();
    setCurrentStep(1);
    setListingDetails(defaultListingDetails);
    setImages([]);
    setSlideDuration(2.5);
    setAspectRatio(ASPECT_RATIOS[0]);
    setTransition("fade");
    setMotionMode("flat");
    setMotionIntensity("medium");
    setReduceMotion(false);
    setRoundedCorners(true);
    setBlurBackground(true);
    setShowEndCard(true);
    setEndCardTemplate("modern");
    setShowLogoOverlay(true);
    setLogoPosition("tr");
    setShowAgentBadge(false);
    setBadgePosition("br");
    setEndConfig({
      ...defaultEndConfig,
      agentName: profile?.display_name || "",
      title: profile?.title || "",
      headshotUrl: profile?.avatar_url || null,
      logoUrl: profile?.logo_url || null,
    });
    setSelectedPreset(getDefaultPreset(ASPECT_RATIOS[0].id));
    setCoverSource('middle');
    setCurrentSlide(0);
    setIsPlaying(false);
    setGeneratedVideo(null);
    setProgress(0);
    toast.success("Started fresh - all inputs cleared");
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button
          variant="ghost"
          size="icon"
          onClick={onBack || (() => window.history.back())}
          className="shrink-0"
        >
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <div className="flex-1">
          <h1 className="text-3xl font-serif font-medium text-foreground tracking-tight">
            Create Video
          </h1>
          <p className="text-muted-foreground mt-1">
            Transform your photos into a professional property video
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={handleStartFresh}
          className="gap-1.5 text-muted-foreground hover:text-destructive hover:border-destructive"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Start Fresh</span>
        </Button>
        {images.length >= 4 && (
          <Badge variant="secondary" className="hidden sm:flex gap-1.5">
            <Clock className="w-3 h-3" />
            ~{estimatedDuration.toFixed(0)}s
          </Badge>
        )}
      </div>

      {/* Step Indicator */}
      <div className="overflow-x-auto pb-2 -mx-4 px-4">
        <div className="flex items-center gap-1 min-w-max">
          {STEPS.map((step, idx) => (
            <div key={step.num} className="flex items-center">
              <motion.button
                onClick={() => step.num <= currentStep && setCurrentStep(step.num)}
                className={cn(
                  "flex items-center gap-1.5 px-3 py-1.5 rounded-full transition-all text-sm",
                  currentStep === step.num
                    ? "bg-primary text-primary-foreground"
                    : currentStep > step.num
                    ? "bg-primary/20 text-primary cursor-pointer"
                    : "bg-muted text-muted-foreground"
                )}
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
              {idx < STEPS.length - 1 && (
                <div className={cn(
                  "w-4 h-0.5 mx-0.5",
                  currentStep > step.num ? "bg-primary" : "bg-muted"
                )} />
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Draft Restored Banner */}
      <AnimatePresence>
        {showDraftBanner && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="flex items-center justify-between gap-4 px-4 py-3 bg-primary/10 border border-primary/20 rounded-lg"
          >
            <div className="flex items-center gap-2">
              <Save className="w-4 h-4 text-primary" />
              <span className="text-sm text-foreground">
                We restored your previous draft.
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowDraftBanner(false)}
                className="text-xs h-7"
              >
                Continue
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  handleStartFresh();
                  setShowDraftBanner(false);
                }}
                className="text-xs h-7 text-destructive hover:text-destructive hover:bg-destructive/10"
              >
                Discard & Start Fresh
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Left: Preview */}
        <Card className="overflow-hidden bg-card/50 backdrop-blur">
          <CardContent className="p-0">
            <div
              className="relative bg-black flex items-center justify-center"
              style={{ aspectRatio: `${aspectRatio.width}/${aspectRatio.height}`, maxHeight: "500px" }}
            >
              {images.length === 0 ? (
                <div className="text-center text-muted-foreground p-8">
                  <ImageIcon className="w-12 h-12 mx-auto mb-3 opacity-50" />
                  <p className="text-sm">Select photos to preview your video</p>
                </div>
              ) : (
                <AnimatePresence mode="wait">
                  <motion.img
                    key={currentSlide}
                    src={images[currentSlide]}
                    alt={`Slide ${currentSlide + 1}`}
                    className="w-full h-full object-cover"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.5, ease: CALM_EASING }}
                  />
                </AnimatePresence>
              )}

              {/* Text Overlay Preview */}
              {images.length > 0 && listingDetails.address && (
                <VideoBrandingOverlay
                  agentName={listingDetails.address}
                  position="bottom-left"
                />
              )}

              {/* Playback Controls */}
              {images.length > 1 && (
                <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2 bg-black/60 backdrop-blur-sm rounded-full px-3 py-1.5">
                  <button
                    onClick={() => setCurrentSlide(prev => (prev - 1 + images.length) % images.length)}
                    className="p-1 hover:bg-white/20 rounded-full transition"
                  >
                    <ChevronLeft className="w-4 h-4 text-white" />
                  </button>
                  <button
                    onClick={() => setIsPlaying(!isPlaying)}
                    className="p-1.5 hover:bg-white/20 rounded-full transition"
                  >
                    {isPlaying ? (
                      <Pause className="w-4 h-4 text-white" />
                    ) : (
                      <Play className="w-4 h-4 text-white" />
                    )}
                  </button>
                  <button
                    onClick={() => setCurrentSlide(prev => (prev + 1) % images.length)}
                    className="p-1 hover:bg-white/20 rounded-full transition"
                  >
                    <ChevronRight className="w-4 h-4 text-white" />
                  </button>
                  <span className="text-white text-xs ml-1">
                    {currentSlide + 1}/{images.length}
                  </span>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Right: Step Content */}
        <Card className="overflow-hidden">
          <CardContent className="p-6">
            <AnimatePresence mode="wait">
              {/* Step 1: Details */}
              {currentStep === 1 && (
                <motion.div
                  key="step-1"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.3, ease: CALM_EASING }}
                >
                  <VideoListingDetails
                    details={listingDetails}
                    onChange={setListingDetails}
                  />
                  <p className="text-xs text-muted-foreground mt-4 italic">
                    Optional — skip to add photos →
                  </p>
                </motion.div>
              )}

              {/* Step 2: Photos */}
              {currentStep === 2 && (
                <motion.div
                  key="step-2"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.3, ease: CALM_EASING }}
                  className="space-y-4"
                >
                  <div>
                    <h3 className="text-lg font-semibold mb-2">Select Photos</h3>
                    <p className="text-sm text-muted-foreground">
                      Choose 4–25 photos from your library. Drag to reorder.
                    </p>
                  </div>

                  {/* Photo Thumbnails */}
                  <div className="grid grid-cols-4 gap-2 max-h-[280px] overflow-y-auto">
                    {images.map((img, idx) => (
                      <motion.div
                        key={`${img}-${idx}`}
                        className="relative aspect-square group"
                        layout
                      >
                        <img
                          src={img}
                          alt={`Photo ${idx + 1}`}
                          className={cn(
                            "w-full h-full object-cover rounded-lg border-2 transition-all",
                            currentSlide === idx ? "border-primary" : "border-transparent"
                          )}
                          onClick={() => setCurrentSlide(idx)}
                        />
                        <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity rounded-lg flex items-center justify-center gap-1">
                          {idx > 0 && (
                            <button
                              onClick={() => moveImage(idx, idx - 1)}
                              className="p-1 bg-white/20 rounded hover:bg-white/40"
                            >
                              <ChevronLeft className="w-3 h-3 text-white" />
                            </button>
                          )}
                          <button
                            onClick={() => removeImage(idx)}
                            className="p-1 bg-destructive/80 rounded hover:bg-destructive"
                          >
                            <X className="w-3 h-3 text-destructive-foreground" />
                          </button>
                          {idx < images.length - 1 && (
                            <button
                              onClick={() => moveImage(idx, idx + 1)}
                              className="p-1 bg-white/20 rounded hover:bg-white/40"
                            >
                              <ChevronRight className="w-3 h-3 text-white" />
                            </button>
                          )}
                        </div>
                        <span className="absolute bottom-1 left-1 text-[10px] bg-black/60 text-white px-1 rounded">
                          {idx + 1}
                        </span>
                      </motion.div>
                    ))}

                    {/* Add More Button */}
                    {images.length < 25 && (
                      <button
                        onClick={() => setShowMediaSelector(true)}
                        className="aspect-square border-2 border-dashed border-muted-foreground/30 rounded-lg flex flex-col items-center justify-center gap-1 hover:border-primary/50 hover:bg-muted/50 transition-all"
                      >
                        <Plus className="w-5 h-5 text-muted-foreground" />
                        <span className="text-[10px] text-muted-foreground">Add</span>
                      </button>
                    )}
                  </div>

                  {/* Count indicator */}
                  <div className="flex items-center justify-between text-sm">
                    <span className={cn(
                      images.length >= 4 ? "text-primary" : "text-destructive"
                    )}>
                      {images.length}/25 photos
                    </span>
                    {images.length < 4 && (
                      <span className="text-muted-foreground">
                        Need at least 4
                      </span>
                    )}
                  </div>
                </motion.div>
              )}

              {/* Step 3: Timing & Style */}
              {currentStep === 3 && (
                <motion.div
                  key="step-3"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.3, ease: CALM_EASING }}
                  className="space-y-6"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="text-lg font-semibold mb-2">Timing & Style</h3>
                      <p className="text-sm text-muted-foreground">
                        Customize duration and transitions
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={handleResetToDefaults}
                      className="text-xs text-muted-foreground hover:text-foreground"
                    >
                      <RefreshCw className="w-3 h-3 mr-1" />
                      Reset to defaults
                    </Button>
                  </div>

                  {/* Duration Slider */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <Label>Slide Duration</Label>
                      <span className="text-sm font-medium">{slideDuration.toFixed(1)}s</span>
                    </div>
                    <Slider
                      value={[slideDuration]}
                      onValueChange={([v]) => setSlideDuration(v)}
                      min={1}
                      max={5}
                      step={0.5}
                      className="w-full"
                    />
                    <p className="text-xs text-muted-foreground">
                      Total duration: ~{(images.length * slideDuration).toFixed(0)} seconds
                    </p>
                  </div>

                  {/* Aspect Ratio */}
                  <div className="space-y-3">
                    <Label>Aspect Ratio</Label>
                    <div className="grid grid-cols-3 gap-2">
                      {ASPECT_RATIOS.map(ratio => (
                        <button
                          key={ratio.id}
                          onClick={() => setAspectRatio(ratio)}
                          className={cn(
                            "p-3 rounded-xl border-2 transition-all text-center",
                            aspectRatio.id === ratio.id
                              ? "border-primary ring-2 ring-primary/20"
                              : "border-border hover:border-primary/50"
                          )}
                        >
                          <p className="font-medium text-sm">{ratio.id}</p>
                          <p className="text-[10px] text-muted-foreground">{ratio.best}</p>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Motion Mode */}
                  <div className="space-y-3">
                    <Label>Motion Style</Label>
                    <div className="grid grid-cols-2 gap-2">
                      {MOTION_MODES.map(mode => (
                        <button
                          key={mode.id}
                          onClick={() => setMotionMode(mode.id)}
                          className={cn(
                            "p-3 rounded-xl border-2 transition-all text-left",
                            motionMode === mode.id
                              ? "border-primary ring-2 ring-primary/20 bg-primary/5"
                              : "border-border hover:border-primary/50"
                          )}
                        >
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-lg">{mode.icon}</span>
                            <p className="font-medium text-sm">{mode.label}</p>
                          </div>
                          <p className="text-[10px] text-muted-foreground">{mode.desc}</p>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Motion Intensity (only show when Cinematic is selected) */}
                  {motionMode === 'perspective' && (
                    <div className="space-y-3">
                      <Label>Intensity</Label>
                      <div className="grid grid-cols-3 gap-2">
                        {MOTION_INTENSITIES.map(intensity => (
                          <button
                            key={intensity.id}
                            onClick={() => setMotionIntensity(intensity.id)}
                            className={cn(
                              "p-2.5 rounded-xl border-2 transition-all text-center",
                              motionIntensity === intensity.id
                                ? "border-primary ring-2 ring-primary/20 bg-primary/5"
                                : "border-border hover:border-primary/50"
                            )}
                          >
                            <p className="font-medium text-sm">{intensity.label}</p>
                            <p className="text-[10px] text-muted-foreground">{intensity.multiplier}</p>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Transition Style */}
                  <div className="space-y-3">
                    <Label>Transition</Label>
                    <div className="grid grid-cols-3 gap-2">
                      {TRANSITIONS.map(t => (
                        <button
                          key={t.id}
                          onClick={() => setTransition(t.id)}
                          className={cn(
                            "p-3 rounded-xl border-2 transition-all text-center",
                            transition === t.id
                              ? "border-primary ring-2 ring-primary/20"
                              : "border-border hover:border-primary/50"
                          )}
                        >
                          <p className="font-medium text-sm">{t.label}</p>
                          <p className="text-[10px] text-muted-foreground">{t.desc}</p>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Visual Options */}
                  <div className="space-y-3">
                    <Label>Visual Style</Label>
                    
                    {/* Rounded Corners Toggle */}
                    <div className="flex items-center justify-between py-2 border rounded-lg px-3">
                      <div>
                        <p className="text-sm font-medium">Rounded Corners</p>
                        <p className="text-xs text-muted-foreground">Soft corners on each slide</p>
                      </div>
                      <Switch
                        checked={roundedCorners}
                        onCheckedChange={setRoundedCorners}
                      />
                    </div>

                    {/* Blur Background Toggle */}
                    <div className="flex items-center justify-between py-2 border rounded-lg px-3">
                      <div>
                        <p className="text-sm font-medium">Blur Background</p>
                        <p className="text-xs text-muted-foreground">Professional fill for mismatched images</p>
                      </div>
                      <Switch
                        checked={blurBackground}
                        onCheckedChange={setBlurBackground}
                      />
                    </div>

                    {/* Reduce Motion Toggle */}
                    <div className="flex items-center justify-between py-2 border rounded-lg px-3">
                      <div>
                        <p className="text-sm font-medium">Reduce Motion</p>
                        <p className="text-xs text-muted-foreground">Minimize movement for accessibility</p>
                      </div>
                      <Switch
                        checked={reduceMotion}
                        onCheckedChange={setReduceMotion}
                      />
                    </div>
                  </div>
                </motion.div>
              )}

              {/* Step 4: Branding */}
              {currentStep === 4 && (
                <motion.div
                  key="step-4"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.3, ease: CALM_EASING }}
                  className="space-y-5"
                >
                  <div>
                    <h3 className="text-lg font-semibold mb-2">Branding & Overlays</h3>
                    <p className="text-sm text-muted-foreground">
                      Customize overlays and end card
                    </p>
                  </div>

                  {/* Logo Overlay */}
                  <div className="space-y-2 border rounded-lg p-3">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-medium">Logo Overlay</p>
                      <Switch checked={showLogoOverlay} onCheckedChange={setShowLogoOverlay} />
                    </div>
                    {showLogoOverlay && (
                      <div className="grid grid-cols-4 gap-1.5 pt-2">
                        {LOGO_POSITIONS.map(pos => (
                          <button
                            key={pos.id}
                            onClick={() => setLogoPosition(pos.id)}
                            className={cn(
                              "py-1.5 px-2 rounded-lg border text-xs transition-all",
                              logoPosition === pos.id ? "border-primary bg-primary/10" : "border-border"
                            )}
                          >
                            {pos.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Agent Badge */}
                  <div className="space-y-2 border rounded-lg p-3">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-medium">Agent Badge</p>
                      <Switch checked={showAgentBadge} onCheckedChange={setShowAgentBadge} />
                    </div>
                    {showAgentBadge && (
                      <div className="grid grid-cols-2 gap-2 pt-2">
                        {BADGE_POSITIONS.map(pos => (
                          <button
                            key={pos.id}
                            onClick={() => setBadgePosition(pos.id)}
                            className={cn(
                              "py-1.5 px-2 rounded-lg border text-xs transition-all",
                              badgePosition === pos.id ? "border-primary bg-primary/10" : "border-border"
                            )}
                          >
                            {pos.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* End Card */}
                  <div className="space-y-3 border rounded-lg p-3">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-medium">End Card</p>
                      <Switch checked={showEndCard} onCheckedChange={setShowEndCard} />
                    </div>
                    {showEndCard && (
                      <>
                        <EndCardTemplates
                          value={endCardTemplate}
                          onChange={(id) => setEndCardTemplate(id as EndCardTemplate)}
                          showCategories={false}
                        />
                        <VideoEndScene
                          config={endConfig}
                          onChange={setEndConfig}
                          profileHeadshot={profile?.avatar_url}
                          profileLogo={profile?.logo_url}
                          profileName={profile?.display_name}
                          profileTitle={profile?.title}
                        />
                      </>
                    )}
                  </div>
                </motion.div>
              )}

              {/* Step 5: Generate & Export */}
              {currentStep === 5 && (
                <motion.div
                  key="step-5"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.3, ease: CALM_EASING }}
                  className="space-y-6"
                >
                  <div>
                    <h3 className="text-lg font-semibold mb-2">Generate & Export</h3>
                    <p className="text-sm text-muted-foreground">
                      Create your video and save it
                    </p>
                  </div>

                  {/* Summary */}
                  <div className="bg-muted/50 rounded-xl p-4 space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Photos</span>
                      <span className="font-medium">{images.length}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Duration</span>
                      <span className="font-medium">~{estimatedDuration.toFixed(0)}s</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Format</span>
                      <span className="font-medium">{aspectRatio.id} ({aspectRatio.best})</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Transition</span>
                      <span className="font-medium capitalize">{transition}</span>
                    </div>
                  </div>

                  {/* Progress Bar */}
                  {isGenerating && (
                    <div className="space-y-2">
                      <Progress value={progress} className="h-2" />
                      <p className="text-xs text-center text-muted-foreground">
                        Generating video... {progress}%
                      </p>
                    </div>
                  )}

                  {/* Generate Button */}
                  {!generatedVideo && (
                    <Button
                      onClick={handleGenerate}
                      disabled={isGenerating || images.length < 4}
                      className="w-full h-12 gap-2"
                      size="lg"
                    >
                      {isGenerating ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          Generating...
                        </>
                      ) : (
                        <>
                          <Video className="w-4 h-4" />
                          Generate Video
                        </>
                      )}
                    </Button>
                  )}

                  {/* Export Actions */}
                  {generatedVideo && (
                    <div className="space-y-4">
                      <div className="flex items-center gap-2 text-primary">
                        <Check className="w-5 h-5" />
                        <span className="font-medium">WebM video ready!</span>
                      </div>

                      {/* WebM Actions */}
                      <div className="grid grid-cols-2 gap-3">
                        <Button
                          onClick={handleDownload}
                          variant="outline"
                          className="gap-2"
                        >
                          <Download className="w-4 h-4" />
                          Download WebM
                        </Button>
                        <Button
                          onClick={handleSaveToLibrary}
                          disabled={isSaving}
                          variant="outline"
                          className="gap-2"
                        >
                          {isSaving ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Save className="w-4 h-4" />
                          )}
                          Save WebM
                        </Button>
                      </div>

                      {/* Divider */}
                      <div className="relative">
                        <div className="absolute inset-0 flex items-center">
                          <span className="w-full border-t" />
                        </div>
                        <div className="relative flex justify-center text-xs uppercase">
                          <span className="bg-card px-2 text-muted-foreground">
                            Social-Ready MP4
                          </span>
                        </div>
                      </div>

                      {/* Export Preset Selector */}
                      {!isMp4Ready && !isConverting && !conversionFailed && (
                        <div className="space-y-4">
                          <div>
                            <Label className="text-sm font-medium mb-2 block">Export Preset</Label>
                            <div className="grid grid-cols-1 gap-2">
                              {availablePresets.map((preset) => {
                                const presetInfo = EXPORT_PRESETS[preset];
                                return (
                                  <button
                                    key={preset}
                                    onClick={() => setSelectedPreset(preset)}
                                    className={cn(
                                      "flex items-center justify-between p-3 rounded-lg border text-left transition-all",
                                      selectedPreset === preset
                                        ? "border-primary bg-primary/10 ring-1 ring-primary"
                                        : "border-border hover:border-muted-foreground/50"
                                    )}
                                  >
                                    <div>
                                      <div className="font-medium text-sm">{presetInfo.label}</div>
                                      <div className="text-xs text-muted-foreground">
                                        {presetInfo.width}×{presetInfo.height} • {presetInfo.platform}
                                      </div>
                                    </div>
                                    {selectedPreset === preset && (
                                      <Check className="w-4 h-4 text-primary" />
                                    )}
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          <Button
                            onClick={() => {
                            startConversion(generatedVideo, aspectRatio.id, selectedPreset, {
                              address: listingDetails.address,
                              motionMode,
                                motionIntensity,
                                transition,
                                slideDuration,
                                photoCount: images.length,
                                endCardTemplate: showEndCard ? endCardTemplate : null,
                              });
                            }}
                            className="w-full gap-2 bg-primary hover:bg-primary/90"
                          >
                            <FileVideo className="w-4 h-4" />
                            Convert to MP4 for {EXPORT_PRESETS[selectedPreset].label}
                          </Button>
                        </div>
                      )}

                      {/* Conversion Progress */}
                      {isConverting && (
                        <div className="space-y-3 p-4 bg-muted/50 rounded-xl">
                          <div className="flex items-center gap-2">
                            <Loader2 className="w-4 h-4 animate-spin text-primary" />
                            <span className="text-sm font-medium">
                              {conversionStatus === 'uploading' ? 'Uploading video...' : `Converting for ${EXPORT_PRESETS[selectedPreset].label}...`}
                            </span>
                          </div>
                          <Progress value={conversionProgress} className="h-2" />
                          <p className="text-xs text-muted-foreground text-center">
                            H.264 + AAC audio • {EXPORT_PRESETS[selectedPreset].width}×{EXPORT_PRESETS[selectedPreset].height}
                          </p>
                        </div>
                      )}

                      {/* Conversion Failed */}
                      {conversionFailed && (
                        <div className="space-y-3 p-4 bg-destructive/10 rounded-xl border border-destructive/20">
                          <p className="text-sm text-destructive font-medium">
                            Conversion failed: {conversionError}
                          </p>
                          <div className="flex gap-2">
                            <Button
                              onClick={() => {
                              retryConversion(generatedVideo, aspectRatio.id, selectedPreset, {
                                address: listingDetails.address,
                              });
                              }}
                              variant="outline"
                              size="sm"
                              className="gap-2"
                            >
                              <RefreshCw className="w-3 h-3" />
                              Retry
                            </Button>
                            <Button
                              onClick={resetConversion}
                              variant="ghost"
                              size="sm"
                            >
                              Dismiss
                            </Button>
                          </div>
                        </div>
                      )}

                      {/* Timeout State */}
                      {conversionTimeout && (
                        <div className="space-y-3 p-4 bg-muted/50 rounded-xl border border-muted">
                          <p className="text-sm font-medium">
                            Conversion is still processing...
                          </p>
                          <p className="text-xs text-muted-foreground">
                            This is taking longer than expected. The video may still be converting in the background.
                          </p>
                          <Button
                            onClick={manualRefresh}
                            variant="outline"
                            size="sm"
                            className="gap-2"
                          >
                            <RefreshCw className="w-3 h-3" />
                            Check Status
                          </Button>
                        </div>
                      )}

                      {/* MP4 Ready */}
                      {isMp4Ready && mp4Url && (
                        <div className="space-y-4 p-4 bg-primary/10 rounded-xl border border-primary/20">
                          <div className="flex items-center gap-2 text-primary">
                            <Check className="w-5 h-5" />
                            <span className="font-medium">MP4 ready!</span>
                          </div>
                          
                          {/* Filename display */}
                          {mp4Filename && (
                            <div className="flex items-center gap-2 p-2 bg-background/50 rounded-lg">
                              <FileVideo className="w-4 h-4 text-muted-foreground shrink-0" />
                              <span className="text-xs font-mono truncate flex-1">{mp4Filename}</span>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-6 w-6 p-0"
                                onClick={copyFilename}
                              >
                                <Copy className="w-3 h-3" />
                              </Button>
                            </div>
                          )}

                          {/* Cover Image Selector */}
                          <div className="pt-2 border-t">
                            <CoverImageSelector
                              value={coverSource}
                              onChange={setCoverSource}
                              images={images}
                              showEndCard={showEndCard}
                            />
                          </div>

                          {/* Download buttons */}
                          <div className="space-y-2">
                            {/* Publish Kit - Primary CTA */}
                            <Button
                              onClick={() => {
                                generateKit({
                                  mp4Url,
                                  mp4Filename: mp4Filename || 'video.mp4',
                                  coverSource,
                                  images,
                                  aspectRatio: { width: aspectRatio.width, height: aspectRatio.height },
                                  listingAddress: listingDetails.address,
                                  agentName: endConfig.agentName,
                                  phone: endConfig.phone,
                                  email: endConfig.email,
                                  exportPreset: selectedPreset,
                                  endCardTemplate: showEndCard ? endCardTemplate : undefined,
                                  showEndCard,
                                });
                              }}
                              disabled={isGeneratingKit}
                              className="w-full gap-2 bg-gradient-to-r from-primary to-primary/80"
                              size="lg"
                            >
                              {isGeneratingKit ? (
                                <>
                                  <Loader2 className="w-4 h-4 animate-spin" />
                                  Creating Kit... {kitProgress}%
                                </>
                              ) : (
                                <>
                                  <Package className="w-4 h-4" />
                                  Download Publish Kit (.zip)
                                </>
                              )}
                            </Button>
                            <p className="text-[10px] text-center text-muted-foreground">
                              Includes: MP4 + Cover Image + Caption + Hashtags + Posting Tips
                            </p>
                            
                            <div className="grid grid-cols-2 gap-2 pt-2">
                              <Button
                                onClick={downloadMp4}
                                variant="outline"
                                className="gap-2"
                                size="sm"
                              >
                                <Download className="w-3 h-3" />
                                MP4 Only
                              </Button>
                              <Button
                                onClick={handleDownload}
                                variant="outline"
                                className="gap-2"
                                size="sm"
                              >
                                <Download className="w-3 h-3" />
                                WebM
                              </Button>
                            </div>
                          </div>

                          {/* Lead Generation Section */}
                          <div className="space-y-3 p-4 bg-gradient-to-br from-primary/5 to-accent/5 rounded-xl border border-primary/20">
                            <div className="flex items-center gap-2">
                              <UserPlus className="w-4 h-4 text-primary" />
                              <span className="font-medium text-sm">Lead Capture</span>
                            </div>
                            
                            {leadPageUrl ? (
                              <div className="space-y-2">
                                <div className="flex items-center gap-2 p-2 bg-background/50 rounded-lg">
                                  <span className="text-xs font-mono truncate flex-1">{leadPageUrl}</span>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="h-6 w-6 p-0 shrink-0"
                                    onClick={() => {
                                      navigator.clipboard.writeText(leadPageUrl);
                                      toast.success("Lead page URL copied!");
                                    }}
                                  >
                                    <Copy className="w-3 h-3" />
                                  </Button>
                                </div>
                                <p className="text-[10px] text-muted-foreground">
                                  Share this link to capture leads from your video
                                </p>
                              </div>
                            ) : (
                              <Button
                                onClick={async () => {
                                  setIsCreatingLeadPage(true);
                                  const page = await createLeadPage({
                                    agentName: endConfig.agentName,
                                    agentTitle: endConfig.title,
                                    agentPhone: endConfig.phone,
                                    agentEmail: endConfig.email,
                                    headshotUrl: endConfig.headshotUrl,
                                    logoUrl: endConfig.logoUrl,
                                    brokerage: endConfig.brokerage,
                                    ctaText: endConfig.callToAction,
                                    ctaUrl: endConfig.ctaUrl || undefined,
                                    propertyAddress: listingDetails.address,
                                  });
                                  if (page) {
                                    const baseUrl = window.location.origin;
                                    setLeadPageUrl(`${baseUrl}/l/${page.slug}`);
                                    toast.success("Lead page created!");
                                  }
                                  setIsCreatingLeadPage(false);
                                }}
                                disabled={isCreatingLeadPage}
                                variant="outline"
                                className="w-full gap-2"
                                size="sm"
                              >
                                {isCreatingLeadPage ? (
                                  <Loader2 className="w-3 h-3 animate-spin" />
                                ) : (
                                  <UserPlus className="w-3 h-3" />
                                )}
                                Generate Lead Capture Page
                              </Button>
                            )}
                          </div>
                          
                          {/* Media save error with retry */}
                          {mediaSaveError ? (
                            <div className="flex items-center justify-between p-2 bg-destructive/10 rounded-lg">
                              <p className="text-xs text-destructive">
                                Failed to save to library
                              </p>
                              <Button
                                onClick={retrySaveToLibrary}
                                variant="ghost"
                                size="sm"
                                className="h-6 text-xs gap-1"
                              >
                                <RefreshCw className="w-3 h-3" />
                                Retry Save
                              </Button>
                            </div>
                          ) : (
                            <p className="text-xs text-muted-foreground text-center">
                              ✓ Saved to Media Library
                            </p>
                          )}
                        </div>
                      )}

                      {/* Save as Defaults */}
                      <div className="pt-2 border-t">
                        <Button
                          variant="outline"
                          onClick={handleSaveAsDefaults}
                          disabled={isSavingDefaults}
                          className="w-full gap-2"
                          size="sm"
                        >
                          {isSavingDefaults ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : (
                            <Save className="w-3 h-3" />
                          )}
                          Save as my default settings
                        </Button>
                        <p className="text-[10px] text-center text-muted-foreground mt-1">
                          These settings will be applied to new videos
                        </p>
                      </div>

                      <Button
                        variant="ghost"
                        onClick={() => {
                          setGeneratedVideo(null);
                          setProgress(0);
                          resetConversion();
                        }}
                        className="w-full text-muted-foreground"
                      >
                        Generate Again
                      </Button>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Navigation Buttons */}
            <div className="flex items-center justify-between mt-6 pt-4 border-t">
              <Button
                variant="ghost"
                onClick={() => setCurrentStep(prev => Math.max(1, prev - 1))}
                disabled={currentStep === 1}
                className="gap-2"
              >
                <ChevronLeft className="w-4 h-4" />
                Back
              </Button>

              {currentStep < 5 && (
                <Button
                  onClick={() => setCurrentStep(prev => Math.min(5, prev + 1))}
                  disabled={!canProceed()}
                  className="gap-2"
                >
                  Next
                  <ChevronRight className="w-4 h-4" />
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
        multiple
        filterType="image"
        maxSelection={25 - images.length}
      />
    </div>
  );
}
