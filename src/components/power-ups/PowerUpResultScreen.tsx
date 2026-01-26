import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Check, 
  Copy, 
  Calendar, 
  Send, 
  Sparkles, 
  Image, 
  Video, 
  Images, 
  Instagram, 
  Facebook, 
  Youtube,
  Clock,
  CheckCircle,
  XCircle,
  RefreshCw,
  Plus,
  X,
  Loader2,
  AlertCircle,
  Zap
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useBrain } from "@/hooks/use-brain";
import { MediaSelectorDialog } from "@/components/media/MediaSelectorDialog";
import { ConfettiCelebration } from "./ConfettiCelebration";

// TikTok icon component
const TikTokIcon = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor">
    <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z"/>
  </svg>
);

// Content type options
const contentTypes = [
  { id: "image", label: "Image Post", icon: Image, description: "Single image" },
  { id: "video", label: "AI Reels", icon: Video, description: "Short video" },
  { id: "carousel", label: "Carousel", icon: Images, description: "Multiple images" },
];

const platforms = [
  { id: "instagram", name: "Instagram", icon: Instagram, color: "text-pink-500" },
  { id: "tiktok", name: "TikTok", icon: TikTokIcon, color: "text-foreground" },
  { id: "youtube", name: "YouTube", icon: Youtube, color: "text-red-500" },
  { id: "facebook", name: "Facebook", icon: Facebook, color: "text-blue-500" },
];

interface MediaItem {
  id: string;
  file_name: string;
  file_path: string;
  file_type: string;
  mime_type: string;
  file_size: number;
  tags: string[];
  is_headshot: boolean;
  is_logo: boolean;
  is_property_media: boolean;
  property_address: string | null;
  created_at: string;
}

interface PowerUpResultScreenProps {
  result: Record<string, unknown>;
  powerUp: {
    name: string;
    tier: string;
  };
  onClose: () => void;
  onCreateAnother: () => void;
}

type PostingStatus = "idle" | "posting" | "success" | "error" | "scheduled";

export function PowerUpResultScreen({ result, powerUp, onClose, onCreateAnother }: PowerUpResultScreenProps) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { recordEvent } = useBrain();
  const [copied, setCopied] = useState(false);
  const [showCelebration, setShowCelebration] = useState(true);
  
  // Content state
  const [selectedContentType, setSelectedContentType] = useState<string>("image");
  const [selectedMedia, setSelectedMedia] = useState<MediaItem[]>([]);
  const [showMediaSelector, setShowMediaSelector] = useState(false);
  const [editedCaption, setEditedCaption] = useState("");
  
  // Caption style selection (new feature)
  const [selectedStyleId, setSelectedStyleId] = useState<string>("viral");
  
  // Platform state
  const [selectedPlatforms, setSelectedPlatforms] = useState<string[]>(["facebook"]);
  
  // Posting state
  const [postingStatus, setPostingStatus] = useState<PostingStatus>("idle");
  const [statusMessage, setStatusMessage] = useState("");
  const [showScheduleOptions, setShowScheduleOptions] = useState(false);
  const [scheduleDate, setScheduleDate] = useState("");
  const [scheduleTime, setScheduleTime] = useState("18:00");
  
  // Social connections state
  const [connectedPlatforms, setConnectedPlatforms] = useState<string[]>([]);
  const [loadingConnections, setLoadingConnections] = useState(true);

  // Parse enhanced result with caption styles
  const content = result as {
    hook?: string;
    caption?: string;
    hashtags?: string[];
    impactScore?: number;
    whyThisWorks?: string;
    captionStyles?: Array<{
      id: string;
      name: string;
      description: string;
      hook: string;
      caption: string;
      recommended: boolean;
    }>;
    brainInsights?: {
      confidence: number;
      appliedTone: string;
      appliedLength: string;
      topPerformingTopics: string[];
      hasMarketData: boolean;
      hasPerformanceData: boolean;
    };
    aiInsights?: string;
  };

  // Get current caption style content
  const getCurrentStyle = () => {
    if (content.captionStyles && content.captionStyles.length > 0) {
      return content.captionStyles.find(s => s.id === selectedStyleId) || content.captionStyles[0];
    }
    return null;
  };

  // Initialize caption with generated content
  useEffect(() => {
    const currentStyle = getCurrentStyle();
    if (currentStyle) {
      const fullCaption = `${currentStyle.hook || ""}\n\n${currentStyle.caption || ""}\n\n${content.hashtags?.map((h) => `#${h}`).join(" ") || ""}`;
      setEditedCaption(fullCaption.trim());
    } else {
      const fullCaption = `${content.hook || ""}\n\n${content.caption || ""}\n\n${content.hashtags?.map((h) => `#${h}`).join(" ") || ""}`;
      setEditedCaption(fullCaption.trim());
    }
  }, [content, selectedStyleId]);

  // Set default schedule date to tomorrow
  useEffect(() => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    setScheduleDate(tomorrow.toISOString().split("T")[0]);
  }, []);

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

  const getPublicUrl = (filePath: string) => {
    const { data } = supabase.storage.from("user-media").getPublicUrl(filePath);
    return data.publicUrl;
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(editedCaption);
    setCopied(true);
    toast.success("Copied to clipboard!");
    setTimeout(() => setCopied(false), 2000);
  };

  const handleMediaSelect = (items: MediaItem[]) => {
    setSelectedMedia(items);
  };

  const removeMedia = (id: string) => {
    setSelectedMedia(selectedMedia.filter((m) => m.id !== id));
  };

  const togglePlatform = (platformId: string) => {
    setSelectedPlatforms((prev) =>
      prev.includes(platformId) ? prev.filter((p) => p !== platformId) : [...prev, platformId]
    );
  };

  const handlePostNow = async () => {
    if (selectedPlatforms.length === 0) {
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
      const mediaUrl = selectedMedia.length > 0 ? getPublicUrl(selectedMedia[0].file_path) : null;

      // Save to scheduled_posts with immediate status
      const { data: post, error: insertError } = await supabase
        .from("scheduled_posts")
        .insert({
          user_id: userId,
          content: content.hook || "",
          caption: editedCaption,
          hook: content.hook || "",
          topic: powerUp.name,
          platforms: selectedPlatforms,
          scheduled_for: new Date().toISOString(),
          status: "processing",
          media_url: mediaUrl,
        })
        .select()
        .single();

      if (insertError) {
        console.error("Error inserting scheduled post:", insertError);
        throw insertError;
      }

      // Call post-to-social edge function
      const { data: postResult, error: postError } = await supabase.functions.invoke("post-to-social", {
        body: {
          postId: post.id,
          userId,
          caption: editedCaption,
          platforms: selectedPlatforms,
          mediaUrl: mediaUrl,
        },
      });

      if (postError) {
        console.error("Error calling post-to-social:", postError);
        throw postError;
      }

      // Check results
      const results = postResult?.results || {};
      const successPlatforms = Object.entries(results)
        .filter(([_, r]: [string, any]) => r.success)
        .map(([p]) => p);

      if (successPlatforms.length > 0) {
        setPostingStatus("success");
        setStatusMessage(`Posted to ${successPlatforms.join(", ")}!`);

        // Record brain learning event
        recordEvent("POSTED", {
          power_up_id: powerUp.name,
          platforms: selectedPlatforms,
          impact_score: content.impactScore,
        });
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
    if (!user || selectedPlatforms.length === 0) {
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
      const mediaUrl = selectedMedia.length > 0 ? getPublicUrl(selectedMedia[0].file_path) : null;

      const { error: insertError } = await supabase.from("scheduled_posts").insert({
        user_id: user.id,
        content: content.hook || "",
        caption: editedCaption,
        hook: content.hook || "",
        topic: powerUp.name,
        platforms: selectedPlatforms,
        scheduled_for: scheduledDateTime.toISOString(),
        status: "pending",
        media_url: mediaUrl,
      });

      if (insertError) throw insertError;

      setPostingStatus("scheduled");
      setStatusMessage(
        `Scheduled for ${scheduledDateTime.toLocaleDateString()} at ${scheduledDateTime.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`
      );
      
      // Record brain learning event
      recordEvent('SCHEDULED', {
        power_up_id: powerUp.name,
        platforms: selectedPlatforms,
        impact_score: content.impactScore
      });
    } catch (error) {
      console.error("Error scheduling:", error);
      setPostingStatus("error");
      setStatusMessage("Failed to schedule. Please try again.");
    }
  };

  // Status Screen
  if (postingStatus === "success" || postingStatus === "scheduled" || postingStatus === "error") {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="space-y-6"
      >
        {/* Confetti for success states */}
        {(postingStatus === "success" || postingStatus === "scheduled") && (
          <ConfettiCelebration isActive={true} duration={3000} />
        )}
        
        <div className={`p-6 rounded-xl text-center ${
          postingStatus === "error" 
            ? "bg-destructive/10 border border-destructive/20" 
            : "bg-accent/10 border border-accent/20"
        }`}>
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", delay: 0.2 }}
            className={`w-16 h-16 rounded-full mx-auto mb-4 flex items-center justify-center ${
              postingStatus === "error" ? "bg-destructive/20" : "bg-accent/20"
            }`}
          >
            {postingStatus === "error" ? (
              <XCircle className="w-8 h-8 text-destructive" />
            ) : postingStatus === "scheduled" ? (
              <Clock className="w-8 h-8 text-accent" />
            ) : (
              <CheckCircle className="w-8 h-8 text-accent" />
            )}
          </motion.div>

          <h3 className="text-lg font-semibold text-foreground mb-2">
            {postingStatus === "error"
              ? "Something Went Wrong"
              : postingStatus === "scheduled"
              ? "Content Scheduled!"
              : "Content Posted!"}
          </h3>

          <p className="text-sm text-muted-foreground mb-4">{statusMessage}</p>

          <div className="flex gap-2 justify-center">
            <Button onClick={onCreateAnother} size="sm">
              <Sparkles className="w-4 h-4 mr-2" />
              Create Another
            </Button>
            {postingStatus === "error" && (
              <Button variant="outline" size="sm" onClick={() => setPostingStatus("idle")}>
                <RefreshCw className="w-4 h-4 mr-2" />
                Try Again
              </Button>
            )}
            <Button variant="ghost" size="sm" onClick={onClose}>
              Done
            </Button>
          </div>
        </div>
      </motion.div>
    );
  }

  return (
    <>
      {/* Confetti celebration on initial render */}
      <ConfettiCelebration isActive={showCelebration} duration={3000} />
      
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -20 }}
        className="space-y-5"
      >
        {/* Enhanced Success header with animation */}
        <motion.div 
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 300 }}
          className="relative overflow-hidden rounded-xl bg-gradient-to-r from-accent/10 via-primary/5 to-accent/10 border border-accent/20 p-4"
        >
          {/* Animated background glow */}
          <motion.div
            className="absolute inset-0 bg-gradient-to-r from-transparent via-accent/5 to-transparent"
            animate={{ x: ["-100%", "100%"] }}
            transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
          />
          
          <div className="relative flex items-center gap-3">
            <motion.div
              initial={{ scale: 0, rotate: -180 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: "spring", delay: 0.2, duration: 0.6 }}
              className="p-2.5 rounded-xl bg-gradient-to-br from-accent to-primary/80 shadow-lg shadow-accent/30"
            >
              <Zap className="w-5 h-5 text-accent-foreground" />
            </motion.div>
            
            <div className="flex-1">
              <motion.p
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.3 }}
                className="font-semibold text-foreground"
              >
                ✨ Content Ready!
              </motion.p>
              <motion.p
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.4 }}
                className="text-xs text-muted-foreground"
              >
                AI-generated and optimized for engagement
              </motion.p>
            </div>
            
            {content.impactScore && (
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", delay: 0.5 }}
              >
                <Badge className="bg-accent text-accent-foreground shadow-lg shadow-accent/30 px-3 py-1">
                  <Sparkles className="w-3 h-3 mr-1" />
                  {content.impactScore}/100
                </Badge>
              </motion.div>
            )}
          </div>
        </motion.div>

      {/* Caption Style Selection - NEW FEATURE */}
      {content.captionStyles && content.captionStyles.length > 1 && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="space-y-2"
        >
          <label className="text-sm font-medium text-muted-foreground flex items-center gap-2">
            <Sparkles className="w-3.5 h-3.5 text-accent" />
            Caption Style
          </label>
          <div className="grid grid-cols-3 gap-2">
            {content.captionStyles.map((style) => (
              <button
                key={style.id}
                onClick={() => setSelectedStyleId(style.id)}
                className={`p-3 rounded-lg border text-center transition-all relative ${
                  selectedStyleId === style.id
                    ? "border-accent bg-accent/10 ring-1 ring-accent"
                    : "border-border hover:border-accent/50"
                }`}
              >
                {style.recommended && (
                  <span className="absolute -top-2 left-1/2 -translate-x-1/2 text-[10px] bg-accent text-accent-foreground px-1.5 py-0.5 rounded-full">
                    Best
                  </span>
                )}
                <div className="text-lg mb-0.5">{style.name.split(" ")[0]}</div>
                <div className={`text-xs font-medium ${selectedStyleId === style.id ? "text-accent" : "text-foreground"}`}>
                  {style.name.split(" ").slice(1).join(" ")}
                </div>
                <div className="text-[10px] text-muted-foreground mt-0.5">{style.description}</div>
              </button>
            ))}
          </div>
        </motion.div>
      )}

      {/* Brain Insights - NEW FEATURE */}
      {content.brainInsights && content.brainInsights.confidence > 30 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="flex items-center gap-2 px-3 py-2 rounded-lg bg-muted/50 border border-border"
        >
          <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4 text-primary" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-medium text-foreground">
              AI Personalized • {content.brainInsights.confidence}% confidence
            </p>
            <p className="text-[10px] text-muted-foreground truncate">
              {content.brainInsights.appliedTone} tone
              {content.brainInsights.hasMarketData && " • Market data applied"}
              {content.brainInsights.hasPerformanceData && " • Learning from your posts"}
            </p>
          </div>
        </motion.div>
      )}

      {/* Content Type Selection */}
      <div className="space-y-2">
        <label className="text-sm font-medium text-muted-foreground">Content Type</label>
        <div className="grid grid-cols-3 gap-2">
          {contentTypes.map((type) => (
            <button
              key={type.id}
              onClick={() => setSelectedContentType(type.id)}
              className={`p-3 rounded-lg border text-center transition-all ${
                selectedContentType === type.id
                  ? "border-accent bg-accent/10 ring-1 ring-accent"
                  : "border-border hover:border-accent/50"
              }`}
            >
              <type.icon className={`w-5 h-5 mx-auto mb-1 ${
                selectedContentType === type.id ? "text-accent" : "text-muted-foreground"
              }`} />
              <div className="text-xs font-medium text-foreground">{type.label}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Media Selection */}
      <div className="space-y-2">
        <label className="text-sm font-medium text-muted-foreground">Media</label>
        {selectedMedia.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {selectedMedia.map((media) => (
              <div key={media.id} className="relative group">
                <div className="w-20 h-20 rounded-lg overflow-hidden border border-border">
                  {media.file_type === "image" ? (
                    <img
                      src={getPublicUrl(media.file_path)}
                      alt={media.file_name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full bg-muted flex items-center justify-center">
                      <Video className="w-6 h-6 text-muted-foreground" />
                    </div>
                  )}
                </div>
                <button
                  onClick={() => removeMedia(media.id)}
                  className="absolute -top-2 -right-2 p-1 rounded-full bg-destructive text-destructive-foreground opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
            <button
              onClick={() => setShowMediaSelector(true)}
              className="w-20 h-20 rounded-lg border-2 border-dashed border-border hover:border-accent/50 flex items-center justify-center transition-colors"
            >
              <Plus className="w-5 h-5 text-muted-foreground" />
            </button>
          </div>
        ) : (
          <Button
            variant="outline"
            className="w-full h-20 border-dashed"
            onClick={() => setShowMediaSelector(true)}
          >
            <Plus className="w-4 h-4 mr-2" />
            Select Media from Library
          </Button>
        )}
      </div>

      {/* Caption Editor */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label className="text-sm font-medium text-muted-foreground">Caption</label>
          <Button variant="ghost" size="sm" onClick={handleCopy} className="h-7">
            {copied ? <Check className="w-3 h-3 mr-1" /> : <Copy className="w-3 h-3 mr-1" />}
            {copied ? "Copied" : "Copy"}
          </Button>
        </div>
        <Textarea
          value={editedCaption}
          onChange={(e) => setEditedCaption(e.target.value)}
          className="min-h-[120px] resize-none"
          placeholder="Your caption..."
        />
      </div>

      {/* Platform Selection */}
      <div className="space-y-2">
        <label className="text-sm font-medium text-muted-foreground">Platforms</label>
        <div className="flex flex-wrap gap-2">
          {platforms.map((platform) => {
            const isSelected = selectedPlatforms.includes(platform.id);
            const isConnected = connectedPlatforms.includes(platform.id);
            return (
              <button
                key={platform.id}
                onClick={() => togglePlatform(platform.id)}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg border transition-all ${
                  isSelected
                    ? "border-accent bg-accent/10 ring-1 ring-accent"
                    : "border-border hover:border-accent/50"
                } ${!isConnected ? "opacity-60" : ""}`}
              >
                <platform.icon className={`w-4 h-4 ${platform.color}`} />
                <span className="text-sm font-medium">{platform.name}</span>
                {isConnected ? (
                  <span className="w-2 h-2 rounded-full bg-success" title="Connected" />
                ) : (
                  <span className="text-[10px] text-muted-foreground">(not connected)</span>
                )}
                {isSelected && isConnected && (
                  <Check className="w-3 h-3 text-accent" />
                )}
              </button>
            );
          })}
        </div>
        {selectedPlatforms.some(p => !connectedPlatforms.includes(p)) && (
          <p className="text-xs text-warning flex items-center gap-1">
            <AlertCircle className="w-3 h-3" />
            Some selected platforms aren't connected. Connect them in Settings to post.
          </p>
        )}
      </div>

      {/* Schedule Options */}
      {showScheduleOptions && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          exit={{ opacity: 0, height: 0 }}
          className="space-y-3 p-3 rounded-lg bg-muted/50 border"
        >
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground">Date</label>
              <Input
                type="date"
                value={scheduleDate}
                onChange={(e) => setScheduleDate(e.target.value)}
                min={new Date().toISOString().split("T")[0]}
                className="h-9"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground">Time</label>
              <Input
                type="time"
                value={scheduleTime}
                onChange={(e) => setScheduleTime(e.target.value)}
                className="h-9"
              />
            </div>
          </div>
          <Button
            onClick={handleSchedule}
            disabled={postingStatus === "posting"}
            className="w-full bg-accent hover:bg-accent/90"
          >
            {postingStatus === "posting" ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Scheduling...
              </>
            ) : (
              <>
                <Calendar className="w-4 h-4 mr-2" />
                Schedule Post
              </>
            )}
          </Button>
        </motion.div>
      )}

      {/* Actions */}
      <div className="flex flex-col gap-2 pt-2">
        {!showScheduleOptions ? (
          <>
            <div className="grid grid-cols-2 gap-2">
              <Button
                variant="outline"
                onClick={() => setShowScheduleOptions(true)}
              >
                <Calendar className="w-4 h-4 mr-2" />
                Schedule
              </Button>
              <Button
                onClick={handlePostNow}
                disabled={postingStatus === "posting" || selectedPlatforms.length === 0 || selectedPlatforms.every(p => !connectedPlatforms.includes(p))}
                className="bg-accent hover:bg-accent/90"
              >
                {postingStatus === "posting" ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Posting...
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4 mr-2" />
                    Post Now
                  </>
                )}
              </Button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Button variant="ghost" onClick={onCreateAnother}>
                <Sparkles className="w-4 h-4 mr-2" />
                Create Another
              </Button>
              <Button variant="ghost" onClick={onClose}>
                Done
              </Button>
            </div>
          </>
        ) : (
          <Button variant="ghost" onClick={() => setShowScheduleOptions(false)}>
            <X className="w-4 h-4 mr-2" />
            Cancel Schedule
          </Button>
        )}
      </div>

      {/* Media Selector Dialog */}
      <MediaSelectorDialog
        open={showMediaSelector}
        onOpenChange={setShowMediaSelector}
        onSelect={handleMediaSelect}
        multiple={selectedContentType === "carousel"}
        filterType={selectedContentType === "video" ? "video" : "image"}
        maxSelection={selectedContentType === "carousel" ? 10 : 1}
      />
    </motion.div>
    </>
  );
}
