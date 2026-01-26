import { useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

type VideoLiteEvent = 
  | "video_lite_viewed"
  | "video_lite_step_completed"
  | "video_lite_export_started"
  | "video_lite_mp4_started"
  | "video_lite_mp4_succeeded"
  | "video_lite_mp4_failed"
  | "video_lite_publish_kit_downloaded"
  | "video_lite_defaults_saved"
  | "video_lite_access_requested";

interface EventProps {
  step?: number;
  step_name?: string;
  export_preset?: string;
  aspect_ratio?: string;
  photo_count?: number;
  duration?: number;
  template?: string;
  error?: string;
  motion_mode?: string;
  [key: string]: unknown;
}

export function useVideoLiteAnalytics() {
  const { user } = useAuth();
  
  const logEvent = useCallback(async (
    eventName: VideoLiteEvent,
    props: EventProps = {}
  ) => {
    if (!user) return;
    
    try {
      await supabase
        .from("analytics_events")
        .insert({
          user_id: user.id,
          event_name: eventName,
          event_props: {
            ...props,
            timestamp: new Date().toISOString(),
          },
        });
    } catch (err) {
      // Silently fail - analytics should never break the app
      console.warn("Analytics event failed:", err);
    }
  }, [user]);
  
  // Convenience methods
  const trackViewed = useCallback(() => {
    logEvent("video_lite_viewed");
  }, [logEvent]);
  
  const trackStepCompleted = useCallback((step: number, stepName: string, props?: EventProps) => {
    logEvent("video_lite_step_completed", {
      step,
      step_name: stepName,
      ...props,
    });
  }, [logEvent]);
  
  const trackExportStarted = useCallback((props: EventProps) => {
    logEvent("video_lite_export_started", props);
  }, [logEvent]);
  
  const trackMp4Started = useCallback((props: EventProps) => {
    logEvent("video_lite_mp4_started", props);
  }, [logEvent]);
  
  const trackMp4Succeeded = useCallback((props: EventProps) => {
    logEvent("video_lite_mp4_succeeded", props);
  }, [logEvent]);
  
  const trackMp4Failed = useCallback((error: string, props?: EventProps) => {
    logEvent("video_lite_mp4_failed", { error, ...props });
  }, [logEvent]);
  
  const trackPublishKitDownloaded = useCallback((props: EventProps) => {
    logEvent("video_lite_publish_kit_downloaded", props);
  }, [logEvent]);
  
  const trackDefaultsSaved = useCallback((props: EventProps) => {
    logEvent("video_lite_defaults_saved", props);
  }, [logEvent]);
  
  const trackAccessRequested = useCallback(() => {
    logEvent("video_lite_access_requested");
  }, [logEvent]);
  
  return {
    logEvent,
    trackViewed,
    trackStepCompleted,
    trackExportStarted,
    trackMp4Started,
    trackMp4Succeeded,
    trackMp4Failed,
    trackPublishKitDownloaded,
    trackDefaultsSaved,
    trackAccessRequested,
  };
}
