import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Sparkles,
  Send,
  Check,
  Loader2,
  Calendar,
  Instagram,
  Facebook,
  Youtube,
  Video,
  Clock,
  ChevronDown,
  Eye,
  AlertCircle,
  CheckCircle,
  XCircle,
  RefreshCw,
  Copy,
  Image,
  Play,
  Film,
  X,
  Images,
  FolderOpen,
  Bookmark,
  Pencil,
  Wand2,
  Lock,
  Download,
  Save,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useBrain } from "@/hooks/use-brain";
import { useSubscription } from "@/hooks/use-subscription";
import { useSavedContent } from "@/hooks/use-saved-content";
import { useContentGeneration, GeneratedContent } from "@/contexts/ContentGenerationContext";
import { useUserProfile } from "@/hooks/use-user-profile";
import { useAIReels } from "@/hooks/use-ai-reels";
import { useCaptionV2Tracking } from "@/hooks/use-caption-v2-tracking";
import { AIVideoGenerator } from "./AIVideoGenerator";
import { FeatureHintPopover } from "@/components/onboarding/FeatureHintPopover";
import { MediaSelectorDialog } from "@/components/media/MediaSelectorDialog";
import { UpgradePrompt, UsageLimitBanner } from "@/components/subscription/UpgradePrompt";
import { PaymentRequiredPrompt } from "@/components/subscription/PaymentRequiredPrompt";
import { BrandColorsPreview, BrandColorsInline } from "./BrandColorsPreview";
import { CanvasEditor } from "./CanvasEditor";
import { PostSuccessCelebration } from "./PostSuccessCelebration";
import { SmartQuickActions } from "./SmartQuickActions";
import { ContentCarouselSlider, CarouselSlide } from "./ContentCarouselSlider";
import { Progress } from "@/components/ui/progress";
import { PlatformCaptionPreview } from "./PlatformCaptionPreview";
import { optimizeForPlatform, getOptimizedCaptionsForPlatforms } from "@/lib/platform-optimizer";
import { GeneratingAnimation } from "./GeneratingAnimation";
import { PostingInProgress, PostingResultScreen } from "./PostingStatusScreens";
import { PromptInputSection } from "./PromptInputSection";
import { ContentPreviewSection } from "./ContentPreviewSection";
import { CreativeMode, inferCreativeMode } from "@/types/creative-modes";

// TikTok icon component
const TikTokIcon = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor">
    <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z"/>
  </svg>
);

// Content type options - now includes AI Reel as separate premium option
const contentTypes = [
  { id: "image", label: "Image Post", icon: Image, color: "bg-primary" },
  { id: "ai-reel", label: "AI Reel", icon: Wand2, color: "bg-gradient-to-r from-purple-500 to-pink-500", premium: true },
  { id: "carousel", label: "Carousel", icon: Images, color: "bg-success" },
];

// Image style options for AI generation
const imageStyles = [
  { id: "luxury", label: "Luxury", emoji: "✨", description: "Elegant, high-end, sophisticated" },
  { id: "modern", label: "Modern", emoji: "🏢", description: "Clean lines, minimalist, contemporary" },
  { id: "cozy", label: "Cozy", emoji: "🏡", description: "Warm, inviting, homey feel" },
  { id: "professional", label: "Professional", emoji: "📸", description: "Polished, trustworthy, classic" },
  { id: "vibrant", label: "Vibrant", emoji: "🌈", description: "Bold colors, energetic, eye-catching" },
];

const platforms = [
  { id: "instagram", name: "Instagram", icon: Instagram, color: "text-pink-500" },
  { id: "tiktok", name: "TikTok", icon: TikTokIcon, color: "text-foreground" },
  { id: "youtube", name: "YouTube", icon: Youtube, color: "text-red-500" },
  { id: "facebook", name: "Facebook", icon: Facebook, color: "text-blue-500" },
];

// topicIdeas removed - now using SmartQuickActions with database-backed suggestions

// GeneratedContent is now imported from ContentGenerationContext

// Visual style definitions for filtering - matches edge function styles
const visualStyleFilters = [
  { id: "all", label: "All Styles", emoji: "✨" },
  { id: "bold-traditional", label: "Bold Traditional", emoji: "🏠" },
  { id: "feature-grid", label: "Feature Grid", emoji: "📊" },
  { id: "luxury-editorial", label: "Luxury Editorial", emoji: "👑" },
  { id: "warm-friendly", label: "Warm & Friendly", emoji: "☀️" },
  { id: "minimal-clean", label: "Minimal Clean", emoji: "✨" },
];

interface ContentCreationFlowProps {
  onSchedule?: (content: GeneratedContent, platforms: string[], date?: Date) => void;
  initialPrompt?: string;
  initialMedia?: string[];
  templateId?: string;
}

type PostingStatus = "idle" | "posting" | "success" | "error" | "scheduled";

// Media item interface for selected media
interface SelectedMediaItem {
  id: string;
  file_name: string;
  file_path: string;
  file_type: string;
  mime_type: string;
}

export function ContentCreationFlow({ onSchedule, initialPrompt, initialMedia, templateId }: ContentCreationFlowProps) {
  const { user } = useAuth();
  const { recordEvent, getBrainContext } = useBrain();
  const { canCreateContent, getRemainingContentCreates, hasFullAccess, canUseMultiplePlatforms, needsPayment, loading: subscriptionLoading, subscription } = useSubscription();
  const { saveContent, isSaving } = useSavedContent();
  const { profile, getBrandVoiceSettings } = useUserProfile();
  const { trackGenerationComplete, trackCaptionEdit, trackRegenerate, trackExport } = useCaptionV2Tracking();
  
  // AI Reels hook for Luma AI integration
  const { 
    isGenerating: isGeneratingAIReel, 
    generationProgress: aiReelProgress, 
    usage: aiReelsUsage, 
    checkUsage: checkAIReelsUsage, 
    generateReel, 
    getTierLabel: getAIReelsTierLabel,
    isProOrHigher 
  } = useAIReels();
  
  // Use context for persistent state across navigation
  const contentGen = useContentGeneration();
  const {
    selectedContentType, setSelectedContentType,
    prompt, setPrompt,
    isGenerating, setIsGenerating,
    generatedContent, setGeneratedContent,
    alternatives, setAlternatives,
    selectedPlatforms, setSelectedPlatforms,
    editedCaption, setEditedCaption,
    selectedMedia, setSelectedMedia,
    selectedImageStyle, setSelectedImageStyle,
    mediaSource, setMediaSource,
    generatingStep, setGeneratingStep,
    resetGeneration,
    prepareForNewGeneration,
  } = contentGen;
  
  const [showAlternatives, setShowAlternatives] = useState(false);
  const [postingStatus, setPostingStatus] = useState<PostingStatus>("idle");
  const [statusMessage, setStatusMessage] = useState("");
  const [showScheduleOptions, setShowScheduleOptions] = useState(false);
  const [scheduleDate, setScheduleDate] = useState("");
  const [scheduleTime, setScheduleTime] = useState("18:00");
  const [showVideoGenerator, setShowVideoGenerator] = useState(false);
  
  // Visual style filter state
  const [selectedStyleFilter, setSelectedStyleFilter] = useState<string>("all");

  // Media selection state
  const [showMediaSelector, setShowMediaSelector] = useState(false);
  const [lastSelection, setLastSelection] = useState<SelectedMediaItem[]>([]);
  
  // Brand overlay state (headshot/logo to show on generated images)
  const [brandOverlayUrl, setBrandOverlayUrl] = useState<string | null>(null);
  // Separate logo URL state - always shows logo on generated images
  const [logoOverlayUrl, setLogoOverlayUrl] = useState<string | null>(null);
  
  // Social connections state
  const [connectedPlatforms, setConnectedPlatforms] = useState<string[]>([]);
  const [loadingConnections, setLoadingConnections] = useState(true);
  
  // Cancel generation state
  const [abortController, setAbortController] = useState<AbortController | null>(null);
  const [pendingPrompt, setPendingPrompt] = useState<string | null>(null);
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  
  // Canvas editor state
  const [showCanvasEditor, setShowCanvasEditor] = useState(false);
  
  // Success celebration state
  const [showCelebration, setShowCelebration] = useState(false);
  const [celebrationPlatforms, setCelebrationPlatforms] = useState<string[]>([]);
  
  // AI Reel generation state
  const [showAIReelSelector, setShowAIReelSelector] = useState(false);
  const [aiReelSourceImage, setAIReelSourceImage] = useState<string | null>(null);
  const [isSavingReelToLibrary, setIsSavingReelToLibrary] = useState(false);
  const [reelSavedToLibrary, setReelSavedToLibrary] = useState(false);
  
  // AI Decision visibility state (for UI display, no logic changes)
  const [detectedIntent, setDetectedIntent] = useState<string | undefined>(undefined);
  const [intentConfidence, setIntentConfidence] = useState<number | undefined>(undefined);
  const [creativeMode, setCreativeMode] = useState<CreativeMode | undefined>(undefined);

  // Check AI Reels usage on mount
  useEffect(() => {
    if (user) {
      checkAIReelsUsage();
    }
  }, [user, checkAIReelsUsage]);

  // Load last selection from localStorage on mount
  useEffect(() => {
    const saved = localStorage.getItem('realtora-last-media-selection');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setLastSelection(parsed);
        }
      } catch (e) {
        console.error('Failed to parse last media selection:', e);
      }
    }
  }, []);

  // Load logo from user profile on mount
  useEffect(() => {
    if (profile?.logo_url) {
      setLogoOverlayUrl(profile.logo_url);
    }
  }, [profile?.logo_url]);

  // Pre-fill prompt from initialPrompt prop (e.g., from suggestions page)
  // This should override any existing prompt when navigating from suggestions
  useEffect(() => {
    if (initialPrompt) {
      setPrompt(initialPrompt);
      toast.success("Hook applied! Ready to generate content", {
        icon: "✨",
        duration: 3000,
      });
    }
  }, [initialPrompt, setPrompt]);

  // Fetch social connections
  useEffect(() => {
    const fetchConnections = async () => {
      if (!user) {
        setLoadingConnections(false);
        return;
      }
      
      try {
        const { data, error } = await supabase
          .from('social_connections')
          .select('platform')
          .eq('user_id', user.id);
        
        if (error) throw error;
        
        const connected = data?.map(c => c.platform) || [];
        setConnectedPlatforms(connected);
      } catch (err) {
        console.error('Error fetching social connections:', err);
      } finally {
        setLoadingConnections(false);
      }
    };
    
    fetchConnections();
  }, [user]);

  // Auto-typing placeholder effect
  const [placeholderText, setPlaceholderText] = useState("");
  const [isTyping, setIsTyping] = useState(true);
  const examplePrompts = [
    "Create a reel about my new listing on Oak Street...",
    "Make a post about first-time buyer tips...",
    "Generate content for an open house this weekend...",
    "Create a video about why now is a great time to buy...",
    "Make a carousel post showcasing kitchen renovations...",
  ];
  const [currentPromptIndex, setCurrentPromptIndex] = useState(0);

  // Typewriter effect for placeholder
  useEffect(() => {
    if (prompt) return; // Don't animate if user has typed something
    
    const currentExample = examplePrompts[currentPromptIndex];
    let charIndex = 0;
    let isDeleting = false;
    let timeout: NodeJS.Timeout;

    const type = () => {
      if (!isDeleting) {
        // Typing forward
        if (charIndex <= currentExample.length) {
          setPlaceholderText(currentExample.slice(0, charIndex));
          charIndex++;
          timeout = setTimeout(type, 50 + Math.random() * 30);
        } else {
          // Pause at end before deleting
          timeout = setTimeout(() => {
            isDeleting = true;
            type();
          }, 2000);
        }
      } else {
        // Deleting
        if (charIndex > 0) {
          charIndex--;
          setPlaceholderText(currentExample.slice(0, charIndex));
          timeout = setTimeout(type, 25);
        } else {
          // Move to next prompt
          isDeleting = false;
          setCurrentPromptIndex((prev) => (prev + 1) % examplePrompts.length);
        }
      }
    };

    type();
    return () => clearTimeout(timeout);
  }, [currentPromptIndex, prompt]);

  // Generating steps for animation
  const generatingSteps = [
    "Analyzing your topic...",
    "Selecting best media from your library...",
    "AI enhancing and blending images...",
    "Crafting the perfect hook...",
    "Content ready!",
  ];

  // Set default schedule date to tomorrow
  useEffect(() => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    setScheduleDate(tomorrow.toISOString().split("T")[0]);
  }, []);

  const getPublicUrl = (filePath: string) => {
    const { data } = supabase.storage.from("user-media").getPublicUrl(filePath);
    return data.publicUrl;
  };

  const handleMediaSelect = (items: SelectedMediaItem[]) => {
    setSelectedMedia(items);
    // Set media source to library when items are selected
    if (items.length > 0) {
      setMediaSource("library");
      localStorage.setItem('realtora-last-media-selection', JSON.stringify(items));
      setLastSelection(items);
    }
    // Auto-detect content type based on selection
    if (items.length > 1) {
      setSelectedContentType("carousel");
    } else if (items.length === 1 && items[0].file_type === "video") {
      setSelectedContentType("video");
    }
    // Track media selection in brain
    recordEvent('GENERATED', { 
      event_subtype: 'media_selected', 
      media_count: items.length,
      media_source: 'user-selected'
    });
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

  const removeSelectedMedia = (id: string) => {
    setSelectedMedia(selectedMedia.filter(m => m.id !== id));
  };

  // Save AI Reel to Media Library
  const handleSaveAIReelToLibrary = async () => {
    if (!generatedContent?.mediaUrl || !user || generatedContent.contentType !== "ai-reel") {
      toast.error("No AI Reel to save");
      return;
    }

    setIsSavingReelToLibrary(true);
    try {
      // Fetch the video from the Luma URL
      const response = await fetch(generatedContent.mediaUrl);
      if (!response.ok) throw new Error("Failed to fetch video");
      
      const videoBlob = await response.blob();
      const fileName = `ai-reel-${Date.now()}.mp4`;
      const filePath = `${user.id}/${fileName}`;

      // Upload to Supabase storage
      const { error: uploadError } = await supabase.storage
        .from("user-media")
        .upload(filePath, videoBlob, {
          contentType: "video/mp4",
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
        mime_type: "video/mp4",
        file_size: videoBlob.size,
        description: generatedContent.hook 
          ? `AI Reel: ${generatedContent.hook.slice(0, 100)}` 
          : "AI Generated Reel",
        tags: ["ai-reel", "ai-generated", "video"],
      });

      if (dbError) throw dbError;

      setReelSavedToLibrary(true);
      toast.success("AI Reel saved to Media Library!");
    } catch (error) {
      console.error("Failed to save AI Reel:", error);
      toast.error("Failed to save AI Reel to library");
    } finally {
      setIsSavingReelToLibrary(false);
    }
  };

  const handleGenerate = async () => {
    // Check generation limit BEFORE generating
    if (!canCreateContent()) {
      // Don't generate - the UI will show upgrade prompt
      toast.error("You've used all 5 free generations. Start your free trial to continue!");
      return;
    }

    // Handle AI Reel generation separately
    if (selectedContentType === "ai-reel") {
      if (!isProOrHigher) {
        toast.error("Upgrade to Pro to use AI Reels");
        return;
      }
      if (selectedMedia.length === 0) {
        toast.error("Please select an image to transform into an AI Reel");
        return;
      }
      
      // Get the public URL for the selected image
      const imageUrl = getPublicUrl(selectedMedia[0].file_path);
      const motionPrompt = prompt.trim() || "Create a smooth, cinematic video with gentle camera movement and subtle motion";
      
      setIsGenerating(true);
      setGeneratingStep(0);
      setReelSavedToLibrary(false); // Reset saved state for new generation
      
      const videoUrl = await generateReel(imageUrl, motionPrompt);
      
      setIsGenerating(false);
      
      if (videoUrl) {
        // Create generated content with the AI reel video
        const content: GeneratedContent = {
          id: crypto.randomUUID(),
          hook: prompt || "AI-generated reel",
          script: "",
          caption: prompt || "Watch this AI-generated transformation ✨",
          hashtags: ["AIReel", "RealEstate", "PropertyVideo", "LumaAI"],
          impactScore: 95,
          mediaUrl: videoUrl,
          thumbnail: getPublicUrl(selectedMedia[0].file_path),
          contentType: "ai-reel",
          mediaSource: "luma-ai",
        };
        
        setGeneratedContent(content);
        setEditedCaption(content.caption + "\n\n" + content.hashtags.map(h => `#${h}`).join(" "));
        
        recordEvent('GENERATED', {
          post_type: 'ai-reel',
          topic: prompt,
          impact_score: content.impactScore,
        });
      }
      
      return;
    }

    if (!prompt.trim() && selectedMedia.length === 0) {
      toast.error("Please describe what content you want or select media");
      return;
    }

    // Clear any cached/stale generation state before starting fresh
    prepareForNewGeneration();

    // Create abort controller for cancellation
    const controller = new AbortController();
    setAbortController(controller);

    setIsGenerating(true);
    setGeneratedContent(null);
    setAlternatives([]);
    setShowAlternatives(false);
    setPostingStatus("idle");
    setGeneratingStep(0);
    setPendingPrompt(null);
    setShowCancelConfirm(false);
    
    // Reset AI decision display state
    setDetectedIntent(undefined);
    setIntentConfidence(undefined);
    
    // Infer creative mode from current UI selections (for display only)
    const hasUserMedia = selectedMedia.length > 0;
    const mediaSrcType = mediaSource === "ai" ? "ai-generated" as const : mediaSource === "ai-select" ? "ai-select" as const : "library" as const;
    const inferredMode = inferCreativeMode(selectedContentType, mediaSrcType, hasUserMedia);
    setCreativeMode(inferredMode.mode);

    // Animate through steps
    let currentStep = 0;
    const stepInterval = setInterval(() => {
      currentStep = Math.min(currentStep + 1, generatingSteps.length - 1);
      setGeneratingStep(currentStep);
    }, 800);

    try {
      // Get brain context for personalized generation
      const brainContext = getBrainContext();
      
      // Get brand voice settings from user profile
      const brandVoice = getBrandVoiceSettings();
      
      // Prepare user-selected media URLs if library or ai-select with manual picks
      const userSelectedMedia = (mediaSource === "library" || (mediaSource === "ai-select" && selectedMedia.length > 0)) && selectedMedia.length > 0 
        ? selectedMedia.map(m => ({
            id: m.id,
            file_path: m.file_path,
            file_type: m.file_type,
            publicUrl: getPublicUrl(m.file_path)
          }))
        : undefined;
      
      let data: any;
      let retryCount = 0;
      const maxRetries = 3;
      
      while (retryCount <= maxRetries) {
        try {
          const response = await supabase.functions.invoke("smart-content-generator", {
            body: {
              prompt: prompt || "Create engaging content for this media",
              userId: user?.id,
              contentType: selectedContentType || "image",
              imageStyle: selectedImageStyle,
              mediaSource,
              autoSelectMedia: false,
              userSelectedMedia,
              applyBrandKit: true,
              generateTextOverlays: true,
              brainContext,
              brandVoice, // Pass brand voice settings from profile
              // Pass feature flags for Creative Director mode
              // NOTE: Edge function ONLY uses body.featureFlags - localStorage is just the dev toggle source
              featureFlags: {
                AI_CREATIVE_DIRECTOR_ENABLED: localStorage.getItem('AI_CREATIVE_DIRECTOR_ENABLED') === 'true',
                CAROUSEL_STORY_ENABLED: localStorage.getItem('CAROUSEL_STORY_ENABLED') === 'true',
                DEBUG_CREATIVE_DIRECTOR: localStorage.getItem('DEBUG_CREATIVE_DIRECTOR') === 'true',
                INTENT_DETECTION_ENABLED: localStorage.getItem('INTENT_DETECTION_ENABLED') === 'true',
                TEMPLATE_INTELLIGENCE_ENABLED: localStorage.getItem('TEMPLATE_INTELLIGENCE_ENABLED') === 'true',
                CAPTION_ENGINE_V2_ENABLED: localStorage.getItem('CAPTION_ENGINE_V2_ENABLED') === 'true',
                CAPTION_STYLE_LEARNING_ENABLED: localStorage.getItem('CAPTION_STYLE_LEARNING_ENABLED') === 'true',
                CAPTION_HUMAN_PLUS_AI_ENABLED: localStorage.getItem('CAPTION_HUMAN_PLUS_AI_ENABLED') === 'true'
              }
            },
          });
          
          if (response.error) {
            throw response.error;
          }
          
          data = response.data;
          break;
        } catch (err) {
          retryCount++;
          console.warn(`[Content Generation] Attempt ${retryCount}/${maxRetries} failed:`, err);
          
          if (retryCount > maxRetries) {
            clearInterval(stepInterval);
            console.error("Edge function error after retries:", err);
            toast.error("Content generation failed. Using backup content...", {
              description: "We'll use template content to get you started.",
            });
            
            // Use fallback content
            const fallback = {
              options: [{
                hook: "🏠 Your next chapter starts here!",
                caption: "Check out this amazing opportunity! Perfect for those looking to make a move.\n\nContact me for details.",
                hashtags: ["realestate", "dreamhome", "homeforsale", "realtor", "property"],
                impactScore: 72,
                contentType: selectedContentType || "image",
              }],
            };
            data = fallback;
            toast.info("Using backup content", {
              description: "Feel free to edit and customize it!",
            });
            break;
          }
          
          // Exponential backoff with jitter
          const delay = Math.min(1000 * Math.pow(2, retryCount - 1) * (0.8 + Math.random() * 0.4), 8000);
          toast.info(`Retrying... (${retryCount}/${maxRetries})`, {
            description: `Waiting ${Math.round(delay / 1000)}s before next attempt`,
          });
          await new Promise(resolve => setTimeout(resolve, delay));
        }
      }

      clearInterval(stepInterval);
      setGeneratingStep(generatingSteps.length - 1);

      // Handle null/undefined data
      if (!data) {
        console.error("No data returned from content generator");
        toast.error("No content was generated. Please try again.");
        setIsGenerating(false);
        return;
      }

      // Debug: Log response structure (without full base64 to avoid console overflow)
      console.log("Smart content generator response structure:", {
        hasOptions: !!data.options,
        optionsCount: data.options?.length || 0,
        hasError: !!data.error,
        hasBrandProfile: !!data.brandProfile,
        firstOptionHasMedia: !!data.options?.[0]?.finalMedia,
        firstOptionMediaLength: data.options?.[0]?.finalMedia?.length || 0,
      });

      if (data.error) {
        console.error("Response error:", data.error);
        if (data.error.includes("Rate limit")) {
          toast.error("Please wait a moment and try again");
        } else if (data.error.includes("Payment")) {
          toast.error("Please add credits to continue");
        } else {
          toast.error(data.error);
          throw new Error(data.error);
        }
        setIsGenerating(false);
        return;
      }

      const options = data.options || [];
      console.log("Options received:", options.length, "items");

      // Helpers to keep UI from crashing on unexpected AI output shapes
      const defaultHashtags = ["RealEstate", "DreamHome", "JustListed", "HomeForSale", "PropertyTour"];
      const normalizeHashtags = (value: any): string[] => {
        if (Array.isArray(value)) {
          return value
            .filter((h): h is string => typeof h === "string")
            .map((h) => h.trim().replace(/^#/, ""))
            .filter(Boolean);
        }
        if (typeof value === "string") {
          return value
            .split(/[\n,]+/)
            .map((h) => h.trim().replace(/^#/, ""))
            .filter(Boolean);
        }
        return [];
      };

      const asPreviewMediaString = (value: any): string => {
        if (typeof value === "string") return value;
        if (Array.isArray(value)) return value[0] || "";
        return "";
      };

      const normalizeMediaUrl = (value: any): string | undefined => {
        const raw = asPreviewMediaString(value);
        const url = raw?.trim();
        if (!url) return undefined;

        // Already a URL we can render
        if (
          url.startsWith("http://") ||
          url.startsWith("https://") ||
          url.startsWith("data:") ||
          url.startsWith("blob:")
        ) {
          return url;
        }

        // Raw base64 (common when image generators return base64 without data URL prefix)
        // Heuristic: long + base64 charset.
        const compact = url.replace(/\s/g, "");
        const looksBase64 = compact.length > 200 && /^[A-Za-z0-9+/=]+$/.test(compact);
        if (looksBase64) {
          return `data:image/png;base64,${compact}`;
        }

        return url;
      };

      // Debug first option structure (safe for string OR array media)
      if (options[0]) {
        const fm = options[0].finalMedia;
        const finalMediaPreview =
          typeof fm === "string"
            ? fm.substring(0, 50)
            : Array.isArray(fm)
              ? `[array:${fm.length}]`
              : "none";

        console.log("First option details:", {
          hasHook: !!options[0].hook,
          hasCaption: !!options[0].caption,
          hasScript: !!options[0].script,
          hasFinalMedia: !!options[0].finalMedia,
          finalMediaType: typeof options[0].finalMedia,
          finalMediaPreview,
          mediaSource: options[0].mediaSource,
        });
      }

      const autoMedia = data.autoSelectedMedia || [];
      
      // Capture template context for brain learning
      const templateContext = data.templateContext || null;
      
      // Capture AI decision data for UI display (from intent detection if enabled)
      if (data.debug?.intentDetection) {
        setDetectedIntent(data.debug.intentDetection.detectedIntent);
        setIntentConfidence(data.debug.intentDetection.confidence);
      } else if (data.intentType) {
        // Fallback: some responses include intentType at top level
        setDetectedIntent(data.intentType);
        setIntentConfidence(data.intentConfidence);
      }

      // Capture brand overlay URL from profile (headshot preferred, then logo)
      if (data.brandProfile?.overlayUrl) {
        setBrandOverlayUrl(data.brandProfile.overlayUrl);
      } else if (data.brandProfile?.headshotUrl) {
        setBrandOverlayUrl(data.brandProfile.headshotUrl);
      } else if (data.brandProfile?.logoUrl) {
        setBrandOverlayUrl(data.brandProfile.logoUrl);
      }
      
      // Always set logo URL separately - this is used for the logo watermark
      if (data.brandProfile?.logoUrl) {
        setLogoOverlayUrl(data.brandProfile.logoUrl);
      }

      // Handle case where no options were returned
      if (options.length === 0) {
        console.warn("No content options returned from AI - using fallback");
        const fallback: GeneratedContent = {
          hook: "Your attention-grabbing hook here ✨",
          script: "Let me show you something special. This is the kind of opportunity that doesn't come around often.",
          caption: `Stop scrolling—this one's different. 🛑\n\nI've been in real estate long enough to know when something special hits the market.\n\n${prompt || "Check out this amazing property!"}\n\nHomes like this don't sit. If you've been waiting for a sign, this is it.\n\nDM me 'INFO' and let's talk. 🏡`,
          hashtags: defaultHashtags,
          impactScore: 82,
          contentType: (selectedContentType || "image") as "video" | "image" | "carousel",
          mediaSource: "none",
        };
        setGeneratedContent(fallback);
        setEditedCaption(fallback.caption + "\n\n" + fallback.hashtags.map((h) => `#${h}`).join(" "));
        toast.success("Content ready!");
        setIsGenerating(false);
        return;
      }

      // Transform options into our format
      const transformedOptions: GeneratedContent[] = options.slice(0, 5).map((opt: any, i: number) => {
        // Use finalMedia from enhanced processing, fallback to user media or auto-selected
        const mediaCandidate = opt.finalMedia ?? opt.generatedImage ?? opt.userMedia;
        let mediaUrl = normalizeMediaUrl(mediaCandidate);

        if (!mediaUrl && autoMedia[i % Math.max(1, autoMedia.length)]) {
          mediaUrl = normalizeMediaUrl(getPublicUrl(autoMedia[i % autoMedia.length].file_path));
        }

        // Determine content type from user selection, not AI response
        const contentTypeOut = (selectedContentType === "image" ? "image"
          : selectedContentType === "carousel" ? "carousel"
          : selectedContentType === "video" ? "video"
          : "image") as "video" | "image" | "carousel";

        // Ensure we have valid content - fallback to generated content if empty
        const hook = opt.hook && String(opt.hook).trim() ? String(opt.hook) : "Your attention-grabbing hook here ✨";
        const script = opt.script && String(opt.script).trim() ? String(opt.script) : "Let me show you something special about this property. This is the kind of opportunity that doesn't come around often.";
        const caption = opt.caption && String(opt.caption).trim()
          ? String(opt.caption)
          : `Stop scrolling—this one's different. 🛑\n\nI've been in real estate long enough to know when something special hits the market. And this? This is one of those moments.\n\n${prompt || "Check out this amazing property!"}\n\nHomes like this don't sit. If you've been waiting for a sign, this is it.\n\nDM me 'INFO' and let's talk. 🏡`;

        const normalizedHashtags = normalizeHashtags(opt.hashtags);
        const hashtags = normalizedHashtags.length > 0 ? normalizedHashtags : defaultHashtags;

        const parsedImpact = typeof opt.impactScore === "number" ? opt.impactScore : Number(opt.impactScore);
        const impactScore = Number.isFinite(parsedImpact)
          ? parsedImpact
          : 75 + Math.floor(Math.random() * 20);

        // Only carousels should ever have slides.
        // (Image/Video types must stay single-media to avoid slideshow UI.)
        const carouselSlides = contentTypeOut === "carousel"
          ? (
              opt.carouselSlides?.map((slide: any, idx: number) => ({
                id: slide.slideNumber || idx + 1,
                slideType: slide.slideType || "cover",
                headline: slide.headline || (idx === 0 ? hook : `Slide ${idx + 1}`),
                subheadline: slide.subheadline || "",
                imageUrl: idx === 0 ? mediaUrl : slide.imageUrl, // Cover slide uses main media
              })) || [
                // Default slides if AI didn't provide them
                { id: 1, slideType: "cover", headline: hook, subheadline: "Swipe to see more →", imageUrl: mediaUrl },
                { id: 2, slideType: "feature", headline: "Key Features", subheadline: "Everything you need to know" },
                { id: 3, slideType: "stats", headline: "Market Insights", subheadline: "Why this property stands out" },
                { id: 4, slideType: "testimonial", headline: "What Makes It Special", subheadline: "From an agent who knows" },
                { id: 5, slideType: "cta", headline: "Ready to See More?", subheadline: "DM me for a private tour" },
              ]
            )
          : undefined;

        return {
          hook,
          script,
          caption,
          hashtags,
          impactScore,
          mediaUrl,
          contentType: contentTypeOut,
          mediaSource: opt.mediaSource || (mediaUrl ? "ai-generated" : "none"),
          // Include visual style metadata
          styleName: opt.styleName || null,
          styleId: opt.styleId || null,
          // Carousel slides for presentation
          carouselSlides,
        };
      });

      // Sort by impact score and pick the best one as "Recommended"
      transformedOptions.sort((a, b) => b.impactScore - a.impactScore);

      if (transformedOptions.length > 0) {
        const best = transformedOptions[0];
        setGeneratedContent(best);
        setEditedCaption(best.caption + "\n\n" + best.hashtags.map((h) => `#${h}`).join(" "));
        setAlternatives(transformedOptions.slice(1));
        toast.success("Content ready!");
        
        // V2 Tracking: Start time-to-export timer
        trackGenerationComplete(best.caption + "\n\n" + best.hashtags.map((h) => `#${h}`).join(" "));
        
        // Record brain learning event for generation - including template context for style learning
        recordEvent('GENERATED', {
          post_type: selectedContentType,
          topic: prompt,
          impact_score: best.impactScore,
          options_count: transformedOptions.length,
          // Track template usage for learning
          template_category: templateContext?.detectedCategory || null,
          // Track style keywords from templates used for personalization
          template_styles: templateContext?.templatesUsed?.flatMap((t: any) => t.styleKeywords || []).slice(0, 5) || []
        });
      } else {
        // Fallback content with correct content type
        const fallback: GeneratedContent = {
          hook: "Your attention-grabbing hook here",
          script: "Your engaging script content...",
          caption: "Your compelling caption ✨",
          hashtags: ["RealEstate", "DreamHome", "JustListed"],
          impactScore: 85,
          contentType: selectedContentType as "video" | "image" | "carousel",
        };
        setGeneratedContent(fallback);
        setEditedCaption(fallback.caption + "\n\n" + fallback.hashtags.map((h) => `#${h}`).join(" "));
      }
    } catch (error: any) {
      // Check if it was cancelled by user
      if (error?.name === 'AbortError' || error?.message?.includes('aborted')) {
        toast.info("Generation cancelled");
      } else {
        console.error("Error generating content:", error);
        toast.error("Something went wrong. Please try again.");
      }
    } finally {
      setIsGenerating(false);
      setAbortController(null);
    }
  };

  // Cancel ongoing generation
  const handleCancelGeneration = () => {
    if (abortController) {
      abortController.abort();
    }
    setIsGenerating(false);
    setAbortController(null);
    setShowCancelConfirm(false);
    setPendingPrompt(null);
    toast.info("Generation stopped");
  };

  // Handle prompt change during generation - show confirmation
  const handlePromptChangeDuringGeneration = (newPrompt: string) => {
    if (isGenerating) {
      setPendingPrompt(newPrompt);
      setShowCancelConfirm(true);
    } else {
      setPrompt(newPrompt);
    }
  };

  // Confirm cancel and use new prompt
  const confirmCancelAndRegenerate = () => {
    handleCancelGeneration();
    if (pendingPrompt !== null) {
      setPrompt(pendingPrompt);
      setPendingPrompt(null);
    }
  };

  const selectAlternative = (alt: GeneratedContent) => {
    if (generatedContent) {
      // V2 Tracking: Count as regenerate
      trackRegenerate();
      
      // Record skip event for the previous content
      recordEvent('SKIPPED', {
        post_type: selectedContentType,
        impact_score: generatedContent.impactScore
      });
      setAlternatives([generatedContent, ...alternatives.filter((a) => a !== alt)]);
    }
    setGeneratedContent(alt);
    setEditedCaption(alt.caption + "\n\n" + alt.hashtags.map((h) => `#${h}`).join(" "));
    setShowAlternatives(false);
    toast.success("Content updated");
  };

  const togglePlatform = (platformId: string) => {
    const isAdding = !selectedPlatforms.includes(platformId);
    
    // Free tier users can only select 1 platform
    if (isAdding && !canUseMultiplePlatforms() && selectedPlatforms.length >= 1) {
      // Replace current selection instead of adding
      setSelectedPlatforms([platformId]);
      toast.info("Free plan allows 1 platform. Upgrade for all platforms.");
      return;
    }
    
    const newPlatforms = selectedPlatforms.includes(platformId) 
      ? selectedPlatforms.filter((p) => p !== platformId) 
      : [...selectedPlatforms, platformId];
    setSelectedPlatforms(newPlatforms);
    // Silent brain tracking for platform preference (only when selecting, not deselecting)
    if (isAdding) {
      recordEvent('GENERATED', { platform: platformId, event_subtype: 'platform_selected' });
    }
  };

  const handlePostNow = async () => {
    if (!generatedContent || selectedPlatforms.length === 0) {
      toast.error("Please select at least one platform");
      return;
    }

    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session) {
      toast.error("Please sign in again to post.");
      return;
    }

    const userId = session.user.id;

    setPostingStatus("posting");
    setStatusMessage("Publishing your content...");

    try {
      // Save to scheduled_posts with immediate status
      const { data: post, error: insertError } = await supabase
        .from("scheduled_posts")
        .insert({
          user_id: userId,
          content: generatedContent.hook,
          caption: editedCaption,
          hook: generatedContent.hook,
          script: generatedContent.script,
          topic: prompt,
          platforms: selectedPlatforms,
          scheduled_for: new Date().toISOString(),
          status: "processing",
          media_url: generatedContent.mediaUrl || null,
          template_id: templateId || null,
        })
        .select()
        .single();

      if (insertError) {
        console.error("Error inserting scheduled post:", insertError);
        throw insertError;
      }

      // Call post-to-social edge function with retry logic
      let postResult: any = null;
      let postRetryCount = 0;
      const postMaxRetries = 2;
      // Get platform-optimized captions
      const optimizedCaptions = getOptimizedCaptionsForPlatforms(editedCaption, selectedPlatforms);
      
      while (postRetryCount <= postMaxRetries) {
        try {
          const { data, error: postError } = await supabase.functions.invoke("post-to-social", {
            body: {
              postId: post.id,
              userId,
              caption: editedCaption, // Base caption
              platformCaptions: optimizedCaptions, // Platform-specific versions
              platforms: selectedPlatforms,
              mediaUrl: generatedContent.mediaUrl || null,
            },
          });
          
          if (postError) throw postError;
          postResult = data;
          break;
        } catch (err) {
          postRetryCount++;
          console.warn(`[Post to Social] Attempt ${postRetryCount}/${postMaxRetries} failed:`, err);
          
          if (postRetryCount > postMaxRetries) {
            console.error("Error calling post-to-social after retries:", err);
            // Update post status to failed but don't throw - allow graceful degradation
            await supabase
              .from("scheduled_posts")
              .update({ status: "failed" })
              .eq("id", post.id);
            
            setPostingStatus("error");
            setStatusMessage("Posting failed. Your content has been saved - try again from Saved Content.");
            toast.error("Posting failed", {
              description: "Your content is saved. Try again later.",
            });
            return;
          }
          
          const delay = 1000 * postRetryCount;
          await new Promise(resolve => setTimeout(resolve, delay));
        }
      }

      // Check results
      const results = postResult?.results || {};
      const successPlatforms = Object.entries(results)
        .filter(([_, r]: [string, any]) => r.success)
        .map(([p]) => p);

      if (successPlatforms.length > 0) {
        setPostingStatus("success");
        setStatusMessage(`Posted to ${successPlatforms.join(", ")}!`);
        
        // Show celebration animation with sound
        setCelebrationPlatforms(successPlatforms);
        setShowCelebration(true);

        // Record brain learning event for posting
        const wasEdited =
          editedCaption !==
          (generatedContent.caption + "\n\n" + generatedContent.hashtags.map((h) => `#${h}`).join(" "));
        
        // V2 Tracking: Track export with final caption
        trackExport('posted', editedCaption);
        
        recordEvent("POSTED", {
          post_type: selectedContentType,
          platforms: selectedPlatforms,
          topic: prompt,
          impact_score: generatedContent.impactScore,
          edited: wasEdited,
        });

        if (onSchedule) {
          onSchedule(generatedContent, selectedPlatforms);
        }
      } else {
        setPostingStatus("error");
        setStatusMessage("Failed to post. Please connect your social accounts first.");
      }
    } catch (error) {
      console.error("Error posting:", error);
      const message = error instanceof Error ? error.message : "Failed to post. Please try again.";
      setPostingStatus("error");
      setStatusMessage(message);
      toast.error(message);
    }
  };

  const handleSchedule = async () => {
    if (!generatedContent || !user || selectedPlatforms.length === 0) {
      toast.error("Please select at least one platform");
      return;
    }

    if (!scheduleDate || !scheduleTime) {
      toast.error("Please select date and time");
      return;
    }

    setPostingStatus("posting");
    setStatusMessage("Scheduling your content...");

    try {
      const scheduledDateTime = new Date(`${scheduleDate}T${scheduleTime}`);

      const { error: insertError } = await supabase.from("scheduled_posts").insert({
        user_id: user.id,
        content: generatedContent.hook,
        caption: editedCaption,
        hook: generatedContent.hook,
        script: generatedContent.script,
        topic: prompt,
        platforms: selectedPlatforms,
        scheduled_for: scheduledDateTime.toISOString(),
        status: "pending",
        media_url: generatedContent.mediaUrl || null,
        template_id: templateId || null,
      });

      if (insertError) throw insertError;

      setPostingStatus("scheduled");
      setStatusMessage(
        `Scheduled for ${scheduledDateTime.toLocaleDateString()} at ${scheduledDateTime.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`
      );
      
      // V2 Tracking: Track export for scheduling
      trackExport('scheduled', editedCaption);
      
      // Record brain learning event for scheduling
      const wasEdited = editedCaption !== (generatedContent.caption + "\n\n" + generatedContent.hashtags.map((h) => `#${h}`).join(" "));
      recordEvent('SCHEDULED', {
        post_type: selectedContentType,
        platforms: selectedPlatforms,
        topic: prompt,
        impact_score: generatedContent.impactScore,
        edited: wasEdited,
        scheduled_time: scheduledDateTime.toISOString()
      });

      if (onSchedule) {
        onSchedule(generatedContent, selectedPlatforms, scheduledDateTime);
      }
    } catch (error) {
      console.error("Error scheduling:", error);
      setPostingStatus("error");
      setStatusMessage("Failed to schedule. Please try again.");
    }
  };

  const resetFlow = () => {
    resetGeneration();
    setShowAlternatives(false);
    setPostingStatus("idle");
    setStatusMessage("");
    setShowScheduleOptions(false);
  };

  // Save content for later
  const handleSaveForLater = async () => {
    if (!generatedContent || !user) {
      toast.error("No content to save");
      return;
    }

    try {
      await saveContent({
        hook: generatedContent.hook,
        script: generatedContent.script,
        caption: editedCaption,
        hashtags: generatedContent.hashtags,
        impact_score: generatedContent.impactScore,
        media_url: generatedContent.mediaUrl,
        content_type: generatedContent.contentType,
        media_source: generatedContent.mediaSource,
        topic: prompt,
        platforms: selectedPlatforms,
      });
      
      // V2 Tracking: Track export for save
      trackExport('saved', editedCaption);
      
      // Record brain event
      recordEvent('GENERATED', {
        event_subtype: 'saved_for_later',
        post_type: selectedContentType,
        topic: prompt,
        impact_score: generatedContent.impactScore,
      });
    } catch (error) {
      console.error("Error saving content:", error);
    }
  };

  const copyCaption = () => {
    navigator.clipboard.writeText(editedCaption);
    toast.success("Caption copied!");
  };

  // Posting in progress screen
  if (postingStatus === "posting") {
    return <PostingInProgress statusMessage={statusMessage} />;
  }

  // Status Screen - Success, Scheduled, or Error
  if (postingStatus === "success" || postingStatus === "scheduled" || postingStatus === "error") {
    return (
      <PostingResultScreen
        status={postingStatus}
        statusMessage={statusMessage}
        onCreateAnother={resetFlow}
        onTryAgain={() => setPostingStatus("idle")}
      />
    );
  }

  // Show payment required prompt if trial has expired or subscription ended
  // BUT only if user hasn't already generated content (don't block viewing generated content)
  if (!subscriptionLoading && needsPayment() && !generatedContent && !isGenerating) {
    return (
      <PaymentRequiredPrompt 
        title="Your trial has ended"
        description="Subscribe now to continue creating unlimited AI content and access all premium features."
      />
    );
  }

  // Show upgrade prompt if user has reached free tier limit (5 generations for free users)
  // BUT only if user hasn't already generated content (don't block viewing generated content)
  if (!subscriptionLoading && !canCreateContent() && !generatedContent && !isGenerating) {
    return (
      <UpgradePrompt 
        title="You've used all 5 free AI generations"
        description="Start your 7-day free trial to unlock unlimited AI content creation, all social platforms, and more."
        showUsage={true}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Usage limit banner - shows when approaching limit */}
      <UsageLimitBanner />
      
      {/* Input Section - Shopify-style clean layout */}
      {!generatedContent && !isGenerating && (
        <PromptInputSection
          prompt={prompt}
          setPrompt={(value) => handlePromptChangeDuringGeneration(value)}
          placeholderText={placeholderText}
          selectedContentType={selectedContentType}
          setSelectedContentType={setSelectedContentType}
          mediaSource={mediaSource}
          setMediaSource={setMediaSource}
          selectedMedia={selectedMedia}
          setSelectedMedia={setSelectedMedia}
          lastSelection={lastSelection}
          selectedImageStyle={selectedImageStyle}
          setSelectedImageStyle={setSelectedImageStyle}
          isProOrHigher={isProOrHigher}
          aiReelsUsage={aiReelsUsage}
          brandColors={profile?.brand_colors}
          onOpenMediaSelector={() => setShowMediaSelector(true)}
          onOpenAIReelSelector={() => setShowAIReelSelector(true)}
          onGenerate={handleGenerate}
          isGenerateDisabled={
            selectedContentType === "ai-reel"
              ? selectedMedia.length === 0 || !isProOrHigher // AI Reels require image + Pro tier
              : !prompt.trim() && selectedMedia.length === 0 // Other types need prompt or media
          }
        />
      )}

      {/* Generating Animation with Image Skeleton Previews */}
      {/* Generating Animation */}
      {isGenerating && (
        <GeneratingAnimation
          generatingStep={generatingStep}
          generatingSteps={generatingSteps}
          onCancel={handleCancelGeneration}
          contentType={selectedContentType}
        />
      )}

      {/* Cancel Confirmation Dialog - when user changes prompt during generation */}
      <Dialog open={showCancelConfirm} onOpenChange={setShowCancelConfirm}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-warning" />
              Stop current generation?
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-muted-foreground">
              Content is still being generated. Would you like to stop and start a new one with your updated prompt?
            </p>
            {pendingPrompt && (
              <div className="p-3 bg-muted rounded-lg">
                <p className="text-xs text-muted-foreground mb-1">New prompt:</p>
                <p className="text-sm text-foreground line-clamp-2">{pendingPrompt}</p>
              </div>
            )}
            <div className="flex gap-3">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => {
                  setShowCancelConfirm(false);
                  setPendingPrompt(null);
                }}
              >
                Keep generating
              </Button>
              <Button
                variant="destructive"
                className="flex-1"
                onClick={confirmCancelAndRegenerate}
              >
                Stop & use new prompt
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Content Ready - Preview & Post */}
      {generatedContent && !isGenerating && postingStatus === "idle" && (
        <ContentPreviewSection
          generatedContent={generatedContent}
          editedCaption={editedCaption}
          setEditedCaption={setEditedCaption}
          selectedPlatforms={selectedPlatforms}
          setSelectedPlatforms={setSelectedPlatforms}
          connectedPlatforms={connectedPlatforms}
          selectedContentType={selectedContentType}
          alternatives={alternatives}
          logoOverlayUrl={logoOverlayUrl}
          brandColors={profile?.brand_colors}
          canUseMultiplePlatforms={canUseMultiplePlatforms()}
          hasFullAccess={hasFullAccess()}
          isSaving={isSaving}
          isSavingReelToLibrary={isSavingReelToLibrary}
          reelSavedToLibrary={reelSavedToLibrary}
          onResetFlow={resetFlow}
          onPostNow={handlePostNow}
          onSchedule={handleSchedule}
          onSaveForLater={handleSaveForLater}
          onSaveAIReelToLibrary={handleSaveAIReelToLibrary}
          onSelectAlternative={selectAlternative}
          onOpenVideoGenerator={() => setShowVideoGenerator(true)}
          showScheduleOptions={showScheduleOptions}
          setShowScheduleOptions={setShowScheduleOptions}
          scheduleDate={scheduleDate}
          setScheduleDate={setScheduleDate}
          scheduleTime={scheduleTime}
          setScheduleTime={setScheduleTime}
          detectedIntent={detectedIntent}
          intentConfidence={intentConfidence}
          creativeMode={creativeMode}
          onCaptionEdit={trackCaptionEdit}
        />
      )}

      {/* Video Generator Dialog */}
      <Dialog open={showVideoGenerator} onOpenChange={setShowVideoGenerator}>
        <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto p-0">
          <DialogHeader className="p-6 pb-0 sticky top-0 bg-background z-10 border-b border-border">
            <div className="flex items-center justify-between">
              <DialogTitle className="flex items-center gap-2">
                <Film className="w-5 h-5 text-primary" />
                Create Video from Content
              </DialogTitle>
            </div>
          </DialogHeader>
          <div className="p-6">
            <AIVideoGenerator
              initialHook={generatedContent?.hook || ""}
              initialCaption={editedCaption}
              initialImages={generatedContent?.mediaUrl ? [generatedContent.mediaUrl] : []}
              onVideoGenerated={(videoUrl) => {
                toast.success("Video created! You can download it now.");
              }}
            />
          </div>
        </DialogContent>
      </Dialog>

      {/* Media Selector Dialog */}
      <MediaSelectorDialog
        open={showMediaSelector}
        onOpenChange={setShowMediaSelector}
        onSelect={handleMediaSelect}
        multiple={selectedContentType === "carousel"}
        filterType="all"
        maxSelection={selectedContentType === "carousel" ? 10 : 1}
      />

      {/* Canvas Design Editor */}
      {showCanvasEditor && generatedContent?.mediaUrl && (
        <CanvasEditor
          imageUrl={generatedContent.mediaUrl}
          hookText={generatedContent.hook}
          logoUrl={logoOverlayUrl}
          headshotUrl={brandOverlayUrl}
          onSave={(dataUrl) => {
            // Update the generated content with edited image
            setGeneratedContent({
              ...generatedContent,
              mediaUrl: dataUrl,
              mediaSource: "user-edited",
            });
            setShowCanvasEditor(false);
          }}
          onClose={() => setShowCanvasEditor(false)}
        />
      )}
      
      {/* Post Success Celebration */}
      <PostSuccessCelebration
        show={showCelebration}
        platforms={celebrationPlatforms}
        onComplete={() => setShowCelebration(false)}
      />
    </div>
  );
}
