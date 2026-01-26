import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useSubscription } from "@/hooks/use-subscription";
import { isVideoGeneratorEnabled } from "@/lib/feature-flags";

interface UsageLimits {
  daily_mp4_limit: number;
}

interface QuotaInfo {
  used: number;
  limit: number;
  remaining: number;
  resetTime: string;
}

interface VideoLiteAccess {
  // Access control
  isEnabled: boolean;
  isLoading: boolean;
  hasServerAccess: boolean;
  hasLocalOverride: boolean;
  
  // Beta request
  hasPendingRequest: boolean;
  requestAccess: () => Promise<boolean>;
  
  // Quota info
  quota: QuotaInfo | null;
  isOverQuota: boolean;
  loadingQuota: boolean;
  refreshQuota: () => Promise<void>;
}

export function useVideoLiteAccess(): VideoLiteAccess {
  const { user } = useAuth();
  const { subscription } = useSubscription();
  
  const [isLoading, setIsLoading] = useState(true);
  const [hasServerAccess, setHasServerAccess] = useState(false);
  const [hasPendingRequest, setHasPendingRequest] = useState(false);
  
  const [quota, setQuota] = useState<QuotaInfo | null>(null);
  const [loadingQuota, setLoadingQuota] = useState(false);
  
  // Check localStorage override
  const hasLocalOverride = isVideoGeneratorEnabled();
  
  // Combined access: server flag OR localStorage override
  const isEnabled = hasServerAccess || hasLocalOverride;
  
  // Calculate if over quota
  const isOverQuota = quota ? quota.remaining <= 0 : false;
  
  // Get next reset time (midnight UTC)
  const getNextResetTime = () => {
    const now = new Date();
    const tomorrow = new Date(now);
    tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
    tomorrow.setUTCHours(0, 0, 0, 0);
    return tomorrow.toISOString();
  };
  
  // Check server-side feature flag
  useEffect(() => {
    const checkAccess = async () => {
      if (!user) {
        setIsLoading(false);
        setHasServerAccess(false);
        return;
      }
      
      try {
        // Check feature_flags table
        const { data: flagData } = await supabase
          .from("feature_flags")
          .select("ai_video_lite_enabled")
          .eq("user_id", user.id)
          .maybeSingle();
        
        setHasServerAccess(flagData?.ai_video_lite_enabled ?? false);
        
        // Check pending beta request
        const { data: requestData } = await supabase
          .from("beta_requests")
          .select("status")
          .eq("user_id", user.id)
          .eq("feature_name", "video_lite")
          .eq("status", "pending")
          .maybeSingle();
        
        setHasPendingRequest(!!requestData);
      } catch (err) {
        console.error("Error checking video lite access:", err);
      } finally {
        setIsLoading(false);
      }
    };
    
    checkAccess();
  }, [user]);
  
  // Load quota info
  const refreshQuota = async () => {
    if (!user) return;
    
    setLoadingQuota(true);
    try {
      // Get user's plan
      const plan = subscription?.tier || "free";
      
      // Get limit for plan
      const { data: limitData } = await supabase
        .from("usage_limits")
        .select("daily_mp4_limit")
        .eq("plan", plan)
        .maybeSingle();
      
      const limit = limitData?.daily_mp4_limit ?? 3;
      
      // Count today's successful conversions
      const todayStart = new Date();
      todayStart.setUTCHours(0, 0, 0, 0);
      
      const { count } = await supabase
        .from("video_jobs")
        .select("*", { count: "exact", head: true })
        .eq("user_id", user.id)
        .eq("status", "completed")
        .gte("created_at", todayStart.toISOString());
      
      const used = count ?? 0;
      
      setQuota({
        used,
        limit,
        remaining: Math.max(0, limit - used),
        resetTime: getNextResetTime(),
      });
    } catch (err) {
      console.error("Error loading quota:", err);
    } finally {
      setLoadingQuota(false);
    }
  };
  
  // Load quota on mount and when subscription changes
  useEffect(() => {
    if (user && isEnabled) {
      refreshQuota();
    }
  }, [user, isEnabled, subscription?.tier]);
  
  // Request beta access
  const requestAccess = async (): Promise<boolean> => {
    if (!user) return false;
    
    try {
      const { error } = await supabase
        .from("beta_requests")
        .insert({
          user_id: user.id,
          feature_name: "video_lite",
          status: "pending",
        });
      
      if (error) {
        // Likely already requested (unique constraint)
        console.error("Error requesting access:", error);
        return false;
      }
      
      setHasPendingRequest(true);
      return true;
    } catch (err) {
      console.error("Error requesting beta access:", err);
      return false;
    }
  };
  
  return {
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
  };
}
