import { useMemo, useCallback } from "react";
import { useSubscription, TRIAL_TIER_LIMITS } from "./use-subscription";

export type PowerUpTier = "basic" | "smart" | "multi-step";

interface PowerUpAccess {
  canAccess: (tier: PowerUpTier) => boolean;
  getAccessLevel: () => "free" | "trial" | "pro" | "full";
  getLockedReason: (tier: PowerUpTier) => string | null;
  getUpgradeMessage: (tier: PowerUpTier) => string;
  isLocked: (tier: PowerUpTier) => boolean;
  trialGenerationsUsed: number;
  trialGenerationsRemaining: number;
  isTrialLimitReached: boolean;
}

/**
 * Hook to determine power-up access based on subscription tier
 * 
 * Access levels:
 * - Free: Only "basic" tier power-ups (5 generations max)
 * - Trial: "basic" + "smart" tier power-ups (60 generations max)
 * - Pro/Agency: All power-ups including "multi-step" (unlimited)
 * - Tester: Full access to everything (unlimited)
 */
export function usePowerUpAccess(): PowerUpAccess {
  const { 
    subscription, 
    hasFullAccess, 
    getEffectiveTier,
    loading,
    contentCreatedCount,
  } = useSubscription();

  const accessLevel = useMemo(() => {
    // If still loading, assume free for safety
    if (loading) return "free";
    
    const effectiveTier = getEffectiveTier();
    
    // Agency tier or tester = full access
    if (effectiveTier === "agency") return "full";
    
    // Pro tier = pro access
    if (effectiveTier === "pro") return "pro";
    
    // Check if trialing
    if (subscription?.status === "trialing" && subscription.trial_ends_at) {
      const trialEnd = new Date(subscription.trial_ends_at);
      if (trialEnd > new Date()) {
        return "trial";
      }
    }
    
    // Default to free
    return "free";
  }, [subscription, getEffectiveTier, loading]);

  // Trial generation tracking
  const trialGenerationsUsed = useMemo(() => {
    return contentCreatedCount || 0;
  }, [contentCreatedCount]);

  const trialGenerationsRemaining = useMemo(() => {
    if (accessLevel === "pro" || accessLevel === "full") {
      return Infinity;
    }
    return Math.max(0, TRIAL_TIER_LIMITS.maxContentCreated - trialGenerationsUsed);
  }, [accessLevel, trialGenerationsUsed]);

  const isTrialLimitReached = useMemo(() => {
    if (accessLevel !== "trial") return false;
    return trialGenerationsUsed >= TRIAL_TIER_LIMITS.maxContentCreated;
  }, [accessLevel, trialGenerationsUsed]);

  const canAccess = useCallback((tier: PowerUpTier): boolean => {
    // If trial limit reached, treat as free (only basic)
    if (isTrialLimitReached && accessLevel === "trial") {
      return tier === "basic";
    }

    switch (accessLevel) {
      case "full":
      case "pro":
        // Pro and full access can use everything
        return true;
      case "trial":
        // Trial can use basic and smart, but not multi-step
        return tier === "basic" || tier === "smart";
      case "free":
      default:
        // Free can only use basic
        return tier === "basic";
    }
  }, [accessLevel, isTrialLimitReached]);

  const isLocked = useCallback((tier: PowerUpTier): boolean => {
    return !canAccess(tier);
  }, [canAccess]);

  const getLockedReason = useCallback((tier: PowerUpTier): string | null => {
    if (canAccess(tier)) return null;

    // Check if trial limit reached
    if (isTrialLimitReached && accessLevel === "trial") {
      return "You've used all 60 trial generations. Upgrade to Pro for unlimited access.";
    }

    switch (accessLevel) {
      case "free":
        if (tier === "smart") {
          return "Start a free trial to unlock AI-powered actions";
        }
        if (tier === "multi-step") {
          return "Upgrade to Pro to unlock advanced workflows";
        }
        break;
      case "trial":
        if (tier === "multi-step") {
          return "Upgrade to Pro to unlock advanced workflows";
        }
        break;
    }
    
    return "Upgrade to unlock this feature";
  }, [accessLevel, canAccess, isTrialLimitReached]);

  const getUpgradeMessage = useCallback((tier: PowerUpTier): string => {
    if (isTrialLimitReached) {
      return "You've reached your 60-generation trial limit. Upgrade to Pro Agent for unlimited content creation.";
    }
    if (tier === "smart" && accessLevel === "free") {
      return "Start your 7-day free trial to unlock AI-powered quick actions (60 generations included)";
    }
    if (tier === "multi-step") {
      return "Upgrade to Pro Agent to access advanced multi-step workflows";
    }
    return "Upgrade your plan to unlock this feature";
  }, [accessLevel, isTrialLimitReached]);

  const getAccessLevel = useCallback(() => accessLevel, [accessLevel]);

  return {
    canAccess,
    getAccessLevel,
    getLockedReason,
    getUpgradeMessage,
    isLocked,
    trialGenerationsUsed,
    trialGenerationsRemaining,
    isTrialLimitReached,
  };
}
