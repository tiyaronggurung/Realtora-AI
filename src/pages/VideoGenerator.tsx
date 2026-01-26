import { useState, useEffect } from "react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { SlideshowVideoCreator } from "@/components/video";
import { VideoGeneratorHero } from "@/components/video/VideoGeneratorHero";
import { motion, AnimatePresence } from "framer-motion";
import type { Easing } from "framer-motion";
import { Lock, Copy, Check, Loader2, Sparkles, Mail } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";
import { useVideoLiteAccess } from "@/hooks/use-video-lite-access";
import { useVideoLiteAnalytics } from "@/hooks/use-video-lite-analytics";

const CALM_EASING: Easing = [0.16, 1, 0.3, 1] as unknown as Easing;
const ENABLE_COMMAND = "localStorage.setItem('AI_VIDEO_GENERATOR_ENABLED','true')";

// Check if we're in development mode
const isDev = import.meta.env.DEV;

export default function VideoGenerator() {
  const [showCreator, setShowCreator] = useState(false);
  const [copied, setCopied] = useState(false);
  
  const {
    isEnabled,
    isLoading,
    hasServerAccess,
    hasLocalOverride,
    hasPendingRequest,
    requestAccess,
    quota,
    isOverQuota,
    loadingQuota,
    refreshQuota,
  } = useVideoLiteAccess();
  
  const { trackViewed, trackAccessRequested } = useVideoLiteAnalytics();
  
  // Track page view when enabled
  useEffect(() => {
    if (isEnabled && !isLoading) {
      trackViewed();
    }
  }, [isEnabled, isLoading, trackViewed]);

  const handleCopyCommand = async () => {
    try {
      await navigator.clipboard.writeText(ENABLE_COMMAND);
      setCopied(true);
      toast.success("Command copied to clipboard!");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Failed to copy");
    }
  };

  const handleRequestAccess = async () => {
    trackAccessRequested();
    const success = await requestAccess();
    if (success) {
      toast.success("Access requested! We'll notify you when approved.");
    } else {
      toast.error("You've already requested access. We'll be in touch!");
    }
  };

  // Loading state
  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </DashboardLayout>
    );
  }

  // Feature gate - show locked state if not enabled
  if (!isEnabled) {
    return (
      <DashboardLayout>
        <div className="max-w-3xl mx-auto px-4 py-12">
          <Card className="bg-card/50 backdrop-blur border-dashed">
            <CardContent className="flex flex-col items-center justify-center py-16 text-center">
              <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
                <Lock className="w-8 h-8 text-muted-foreground" />
              </div>
              <h2 className="text-2xl font-serif font-medium mb-2">Video Lite is in Beta</h2>
              <p className="text-muted-foreground max-w-md mb-6">
                Create stunning property videos from your photos with just a few clicks.
                We're rolling out access gradually.
              </p>
              
              {/* Request Access Button */}
              <Button
                onClick={handleRequestAccess}
                disabled={hasPendingRequest}
                className="gap-2 mb-6"
                size="lg"
              >
                {hasPendingRequest ? (
                  <>
                    <Check className="w-4 h-4" />
                    Access Requested
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    Request Early Access
                  </>
                )}
              </Button>
              
              {hasPendingRequest && (
                <p className="text-sm text-muted-foreground mb-6">
                  We'll email you when your access is approved!
                </p>
              )}
              
              {/* Dev override - only visible in development */}
              {isDev && (
                <div className="bg-muted/50 rounded-lg p-4 w-full max-w-md space-y-3 border border-dashed">
                  <Badge variant="outline" className="text-xs">Dev Mode</Badge>
                  <p className="text-sm text-muted-foreground">
                    Enable in browser console:
                  </p>
                  <code className="block text-xs bg-background/80 rounded px-3 py-2 font-mono text-foreground break-all">
                    {ENABLE_COMMAND}
                  </code>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleCopyCommand}
                    className="w-full gap-2"
                  >
                    {copied ? (
                      <>
                        <Check className="w-4 h-4" />
                        Copied!
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4" />
                        Copy command
                      </>
                    )}
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="max-w-7xl mx-auto px-4 py-6">
        {/* Quota Display */}
        {quota && (
          <div className="mb-4 flex items-center justify-between p-3 rounded-lg bg-muted/50">
            <div className="flex items-center gap-3">
              <span className="text-sm text-muted-foreground">
                MP4 Conversions Today:
              </span>
              <div className="flex items-center gap-2">
                <Progress 
                  value={(quota.used / quota.limit) * 100} 
                  className="w-24 h-2" 
                />
                <span className="text-sm font-medium">
                  {quota.used}/{quota.limit}
                </span>
              </div>
            </div>
            {isOverQuota && (
              <Badge variant="destructive" className="text-xs">
                Limit reached
              </Badge>
            )}
          </div>
        )}
        
        <AnimatePresence mode="wait">
          {!showCreator ? (
            <motion.div
              key="hero"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.4, ease: CALM_EASING }}
            >
              <VideoGeneratorHero onGetStarted={() => setShowCreator(true)} />
            </motion.div>
          ) : (
            <motion.div
              key="creator"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.4, ease: CALM_EASING }}
            >
              <SlideshowVideoCreator onBack={() => setShowCreator(false)} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </DashboardLayout>
  );
}
