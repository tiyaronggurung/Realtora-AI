import { useState, useEffect, useCallback, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useSubscription } from "./use-subscription";

export interface TrialChecklistItem {
  id: string;
  label: string;
  completed: boolean;
  description: string;
}

interface TrialActivationState {
  isTrialing: boolean;
  daysRemaining: number;
  trialStartedAt: Date | null;
  trialEndsAt: Date | null;
  checklistItems: TrialChecklistItem[];
  completedCount: number;
  totalCount: number;
  progressPercent: number;
  daysSinceTrialStart: number;
  shouldShowDay2Nudge: boolean;
  shouldShowDay6Nudge: boolean;
}

export function useTrialActivation() {
  const { user } = useAuth();
  const { subscription } = useSubscription();
  
  const [hasMp4Created, setHasMp4Created] = useState(false);
  const [hasPublishKitDownloaded, setHasPublishKitDownloaded] = useState(false);
  const [hasLeadPageCreated, setHasLeadPageCreated] = useState(false);
  const [loading, setLoading] = useState(true);
  const [trialBannerDismissed, setTrialBannerDismissed] = useState(false);
  
  // Calculate trial timing (UTC-safe)
  const trialEndsAt = useMemo(() => {
    if (!subscription?.trial_ends_at) return null;
    return new Date(subscription.trial_ends_at);
  }, [subscription?.trial_ends_at]);
  
  const trialStartedAt = useMemo(() => {
    if (!trialEndsAt) return null;
    // Trial is 7 days, so started = ends - 7 days
    const start = new Date(trialEndsAt);
    start.setDate(start.getDate() - 7);
    return start;
  }, [trialEndsAt]);
  
  const daysRemaining = useMemo(() => {
    if (!trialEndsAt) return 0;
    const now = new Date();
    const diffMs = trialEndsAt.getTime() - now.getTime();
    return Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
  }, [trialEndsAt]);
  
  const daysSinceTrialStart = useMemo(() => {
    if (!trialStartedAt) return 0;
    const now = new Date();
    const diffMs = now.getTime() - trialStartedAt.getTime();
    return Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
  }, [trialStartedAt]);
  
  const isTrialing = subscription?.status === "trialing" && daysRemaining > 0;
  
  // Fetch checklist progress
  const fetchChecklistProgress = useCallback(async () => {
    if (!user?.id) return;
    
    setLoading(true);
    
    try {
      // Check for completed MP4 (video_jobs with status 'completed')
      const { count: mp4Count } = await supabase
        .from("video_jobs")
        .select("*", { count: "exact", head: true })
        .eq("user_id", user.id)
        .eq("status", "completed");
      
      setHasMp4Created((mp4Count || 0) > 0);
      
      // Check for Publish Kit download (analytics event)
      const { count: publishKitCount } = await supabase
        .from("analytics_events")
        .select("*", { count: "exact", head: true })
        .eq("user_id", user.id)
        .eq("event_name", "video_lite_publish_kit_downloaded");
      
      setHasPublishKitDownloaded((publishKitCount || 0) > 0);
      
      // Check for Lead Capture Page created
      const { count: leadPageCount } = await supabase
        .from("video_lead_pages")
        .select("*", { count: "exact", head: true })
        .eq("user_id", user.id);
      
      setHasLeadPageCreated((leadPageCount || 0) > 0);
    } catch (err) {
      console.warn("Failed to fetch trial checklist progress:", err);
    } finally {
      setLoading(false);
    }
  }, [user?.id]);
  
  useEffect(() => {
    if (isTrialing) {
      fetchChecklistProgress();
    }
  }, [isTrialing, fetchChecklistProgress]);
  
  // Build checklist items
  const checklistItems: TrialChecklistItem[] = useMemo(() => [
    {
      id: "mp4",
      label: "Create first MP4",
      completed: hasMp4Created,
      description: "Generate a video and convert it to MP4 format",
    },
    {
      id: "publish_kit",
      label: "Download Publish Kit",
      completed: hasPublishKitDownloaded,
      description: "Export your video with captions and cover image",
    },
    {
      id: "lead_page",
      label: "Generate Lead Capture Page",
      completed: hasLeadPageCreated,
      description: "Create a branded landing page to capture leads",
    },
  ], [hasMp4Created, hasPublishKitDownloaded, hasLeadPageCreated]);
  
  const completedCount = checklistItems.filter(item => item.completed).length;
  const totalCount = checklistItems.length;
  const progressPercent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
  
  // Nudge logic
  const shouldShowDay2Nudge = daysSinceTrialStart >= 2 && completedCount < 1;
  const shouldShowDay6Nudge = daysRemaining <= 2 && completedCount < 2;
  
  // Analytics logging
  const logTrialEvent = useCallback(async (
    eventName: string,
    props: Record<string, unknown> = {}
  ) => {
    if (!user?.id) return;
    
    try {
      await supabase
        .from("analytics_events")
        .insert({
          user_id: user.id,
          event_name: eventName,
          event_props: {
            ...props,
            days_remaining: daysRemaining,
            checklist_completed: completedCount,
            checklist_total: totalCount,
            timestamp: new Date().toISOString(),
          },
        });
    } catch (err) {
      console.warn("Failed to log trial event:", err);
    }
  }, [user?.id, daysRemaining, completedCount, totalCount]);
  
  const logBannerViewed = useCallback(() => {
    logTrialEvent("trial_banner_viewed");
  }, [logTrialEvent]);
  
  const logChecklistOpened = useCallback(() => {
    logTrialEvent("trial_checklist_opened");
  }, [logTrialEvent]);
  
  const logChecklistCompleted = useCallback(() => {
    if (!trialStartedAt) return;
    
    const completionTimeHours = Math.round(
      (new Date().getTime() - trialStartedAt.getTime()) / (1000 * 60 * 60)
    );
    
    logTrialEvent("trial_checklist_completed", {
      completion_time_hours: completionTimeHours,
    });
  }, [logTrialEvent, trialStartedAt]);
  
  // Watch for checklist completion
  useEffect(() => {
    if (completedCount === totalCount && totalCount > 0 && !loading) {
      logChecklistCompleted();
    }
  }, [completedCount, totalCount, loading, logChecklistCompleted]);
  
  const state: TrialActivationState = {
    isTrialing,
    daysRemaining,
    trialStartedAt,
    trialEndsAt,
    checklistItems,
    completedCount,
    totalCount,
    progressPercent,
    daysSinceTrialStart,
    shouldShowDay2Nudge,
    shouldShowDay6Nudge,
  };
  
  return {
    ...state,
    loading,
    trialBannerDismissed,
    setTrialBannerDismissed,
    refetchProgress: fetchChecklistProgress,
    logBannerViewed,
    logChecklistOpened,
    logChecklistCompleted,
  };
}
