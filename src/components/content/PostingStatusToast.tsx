import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { CheckCircle, XCircle, Clock, Loader2, X, Instagram, Facebook, Youtube } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useRealtimePosts, PostUpdate } from "@/hooks/use-realtime-posts";

const TikTokIcon = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor">
    <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z"/>
  </svg>
);

const platformIcons: Record<string, React.ComponentType<{ className?: string }>> = {
  instagram: Instagram,
  facebook: Facebook,
  youtube: Youtube,
  tiktok: TikTokIcon,
};

const statusConfig: Record<string, { icon: React.ComponentType<{ className?: string }>; color: string; bg: string; label: string; spin?: boolean }> = {
  pending: { icon: Clock, color: "text-warning", bg: "bg-warning/10", label: "Scheduled" },
  posting: { icon: Loader2, color: "text-primary", bg: "bg-primary/10", label: "Posting...", spin: true },
  posted: { icon: CheckCircle, color: "text-success", bg: "bg-success/10", label: "Posted!" },
  failed: { icon: XCircle, color: "text-destructive", bg: "bg-destructive/10", label: "Failed" },
  processing: { icon: Loader2, color: "text-accent", bg: "bg-accent/10", label: "Processing", spin: true },
};

export function PostingStatusToast() {
  const [visible, setVisible] = useState(false);
  const [currentUpdate, setCurrentUpdate] = useState<PostUpdate | null>(null);
  const [autoHideTimer, setAutoHideTimer] = useState<NodeJS.Timeout | null>(null);

  const handleUpdate = (update: PostUpdate) => {
    setCurrentUpdate(update);
    setVisible(true);

    // Clear existing timer
    if (autoHideTimer) clearTimeout(autoHideTimer);

    // Auto-hide after 5 seconds for success/failure
    if (update.status === "posted" || update.status === "failed") {
      const timer = setTimeout(() => setVisible(false), 5000);
      setAutoHideTimer(timer);
    }
  };

  useRealtimePosts(handleUpdate);

  useEffect(() => {
    return () => {
      if (autoHideTimer) clearTimeout(autoHideTimer);
    };
  }, [autoHideTimer]);

  if (!currentUpdate) return null;

  const config = statusConfig[currentUpdate.status as keyof typeof statusConfig] || statusConfig.pending;
  const StatusIcon = config.icon;

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, y: 50, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 50, scale: 0.95 }}
          transition={{ type: "spring", damping: 20, stiffness: 300 }}
          className="fixed bottom-4 right-4 z-50"
        >
          <div className={`${config.bg} backdrop-blur-xl border border-border/50 rounded-xl p-4 shadow-2xl min-w-[300px] max-w-[400px]`}>
            <div className="flex items-start gap-3">
              <div className={`p-2 rounded-lg ${config.bg}`}>
                <StatusIcon className={`w-5 h-5 ${config.color} ${config.spin ? "animate-spin" : ""}`} />
              </div>
              
              <div className="flex-1">
                <div className="flex items-center justify-between mb-1">
                  <h4 className="font-semibold text-foreground">{config.label}</h4>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6 -mr-2 -mt-1"
                    onClick={() => setVisible(false)}
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>
                
                <p className="text-sm text-muted-foreground mb-2">
                  {currentUpdate.status === "posted" && "Your content was published successfully"}
                  {currentUpdate.status === "posting" && "Publishing to your connected accounts..."}
                  {currentUpdate.status === "pending" && "Content scheduled for posting"}
                  {currentUpdate.status === "failed" && "There was an issue posting your content"}
                  {currentUpdate.status === "processing" && "Processing your content..."}
                </p>

                {/* Platform icons */}
                <div className="flex items-center gap-2">
                  {currentUpdate.platforms?.map((platform) => {
                    const Icon = platformIcons[platform];
                    const result = currentUpdate.post_results?.[platform];
                    const success = result?.success;
                    
                    return Icon ? (
                      <div
                        key={platform}
                        className={`p-1.5 rounded-md ${
                          success === true ? "bg-success/20" : 
                          success === false ? "bg-destructive/20" : 
                          "bg-muted"
                        }`}
                      >
                        <Icon className={`w-4 h-4 ${
                          success === true ? "text-success" :
                          success === false ? "text-destructive" :
                          "text-muted-foreground"
                        }`} />
                      </div>
                    ) : null;
                  })}
                </div>
              </div>
            </div>

            {/* Progress bar for posting status */}
            {currentUpdate.status === "posting" && (
              <motion.div
                className="mt-3 h-1 bg-muted rounded-full overflow-hidden"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
              >
                <motion.div
                  className="h-full bg-primary"
                  initial={{ width: "0%" }}
                  animate={{ width: "100%" }}
                  transition={{ duration: 3, ease: "easeInOut" }}
                />
              </motion.div>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
