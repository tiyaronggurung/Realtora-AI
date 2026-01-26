import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

// Hook version - increment to force re-render on HMR issues
const _HOOK_VERSION = 2;
export type SubscriptionTier = 'free' | 'pro' | 'agency';
export type SubscriptionStatus = 'free' | 'trialing' | 'active' | 'cancelled' | 'expired';

// Demo/Tester account with full access (bypasses all subscription restrictions)
const DEMO_ACCOUNT_EMAIL = 'tester@realtora.ai';

export interface Subscription {
  id: string;
  user_id: string;
  tier: SubscriptionTier;
  status: SubscriptionStatus;
  trial_ends_at: string | null;
  current_period_ends_at: string | null;
  scheduled_tier: SubscriptionTier | null;
  scheduled_change_at: string | null;
  created_at: string;
  updated_at: string;
}

// Free tier limits
export const FREE_TIER_LIMITS = {
  maxContentCreated: 5, // 5 free generations before trial
  maxPlatforms: 1,
};

// Trial tier limits
export const TRIAL_TIER_LIMITS = {
  maxContentCreated: 60, // 60 total generations during trial
};

// Tier hierarchy for comparison
const TIER_LEVELS: Record<SubscriptionTier, number> = {
  free: 0,
  pro: 1,
  agency: 2,
};

// Pricing info
export const TIER_PRICING: Record<SubscriptionTier, { monthly: number; name: string }> = {
  free: { monthly: 0, name: 'Free' },
  pro: { monthly: 39.99, name: 'Pro Agent' },
  agency: { monthly: 360, name: 'Agency' },
};

// Check if current user is the demo/tester account
export const isDemoAccount = (email?: string | null): boolean => {
  return email?.toLowerCase() === DEMO_ACCOUNT_EMAIL.toLowerCase();
};

export function useSubscription() {
  const { user } = useAuth();
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [loading, setLoading] = useState(true);
  const [contentCreatedCount, setContentCreatedCount] = useState(0);

  // Fetch subscription
  const fetchSubscription = useCallback(async () => {
    if (!user?.id) {
      setSubscription(null);
      setLoading(false);
      return;
    }

    try {
      const { data, error } = await supabase
        .from('user_subscriptions' as any)
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle();

      if (error) throw error;
      setSubscription(data as unknown as Subscription);
    } catch (error) {
      console.error('Error fetching subscription:', error);
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  // Fetch content created count for usage limits - count GENERATIONS not just posts
  const fetchContentCount = useCallback(async () => {
    if (!user?.id) {
      setContentCreatedCount(0);
      return;
    }

    try {
      // Count brain_events with GENERATED type to track actual generations
      const { count, error } = await supabase
        .from('brain_events')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', user.id)
        .eq('event_type', 'GENERATED');

      if (error) throw error;
      setContentCreatedCount(count || 0);
    } catch (error) {
      console.error('Error fetching content count:', error);
    }
  }, [user?.id]);

  // Helper to log billing events
  const logBillingEvent = useCallback(async (
    eventType: string,
    description: string,
    tier?: string,
    amount: number = 0
  ) => {
    if (!user?.id) return;
    
    try {
      await supabase
        .from('billing_events' as any)
        .insert({
          user_id: user.id,
          event_type: eventType,
          description,
          tier,
          amount,
          invoice_id: `INV-${Date.now()}`,
          status: 'completed',
        });
    } catch (error) {
      console.error('Failed to log billing event:', error);
    }
  }, [user?.id]);

  // Check if user has ever used a trial before
  const hasUsedTrial = useCallback(async (): Promise<boolean> => {
    if (!user?.id) return false;

    try {
      // Check billing events for any previous trial
      const { data, error } = await supabase
        .from('billing_events' as any)
        .select('id')
        .eq('user_id', user.id)
        .eq('event_type', 'trial_started')
        .limit(1);

      if (error) throw error;
      return (data && data.length > 0);
    } catch (error) {
      console.error('Error checking trial history:', error);
      return false;
    }
  }, [user?.id]);

  // Start trial - ONLY for Pro tier, one-time use only
  const startTrial = useCallback(async (tier: 'pro' | 'agency') => {
    if (!user?.id) return { success: false, error: 'Not authenticated' };

    // Trials are only available for Pro tier
    if (tier !== 'pro') {
      toast.error('Trials are only available for the Pro plan');
      return { success: false, error: 'Trials are only available for Pro tier' };
    }

    // Check if user has already used their trial
    const alreadyUsedTrial = await hasUsedTrial();
    if (alreadyUsedTrial) {
      toast.error('You have already used your one-time trial');
      return { success: false, error: 'Trial already used' };
    }

    const trialEndsAt = new Date();
    trialEndsAt.setDate(trialEndsAt.getDate() + 7); // 7 days from now

    try {
      const { error } = await supabase
        .from('user_subscriptions' as any)
        .update({
          tier: 'pro',
          status: 'trialing',
          trial_ends_at: trialEndsAt.toISOString(),
          scheduled_tier: null,
          scheduled_change_at: null,
        })
        .eq('user_id', user.id);

      if (error) throw error;

      // Log billing event
      await logBillingEvent(
        'trial_started',
        'Started 7-day Pro Agent trial',
        'pro',
        0
      );

      toast.success('Your 7-day Pro trial has started!');
      await fetchSubscription();
      return { success: true };
    } catch (error: any) {
      toast.error('Failed to start trial');
      return { success: false, error: error.message };
    }
  }, [user?.id, fetchSubscription, logBillingEvent, hasUsedTrial]);

  // Schedule downgrade - user keeps current tier until period ends
  const scheduleDowngrade = useCallback(async (toTier: SubscriptionTier) => {
    if (!user?.id || !subscription) return { success: false, error: 'Not authenticated' };

    // Calculate when the change should happen
    let changeAt: Date;
    
    if (subscription.status === 'trialing' && subscription.trial_ends_at) {
      changeAt = new Date(subscription.trial_ends_at);
    } else if (subscription.current_period_ends_at) {
      changeAt = new Date(subscription.current_period_ends_at);
    } else {
      // If no period end set, create one (30 days from now for active, immediate for others)
      changeAt = new Date();
      if (subscription.status === 'active') {
        changeAt.setDate(changeAt.getDate() + 30);
      }
    }

    try {
      const { error } = await supabase
        .from('user_subscriptions' as any)
        .update({
          scheduled_tier: toTier,
          scheduled_change_at: changeAt.toISOString(),
          current_period_ends_at: changeAt.toISOString(),
        })
        .eq('user_id', user.id);

      if (error) throw error;

      const fromTierName = TIER_PRICING[subscription.tier].name;
      const toTierName = TIER_PRICING[toTier].name;

      await logBillingEvent(
        'downgrade_scheduled',
        `Scheduled downgrade from ${fromTierName} to ${toTierName} on ${changeAt.toLocaleDateString()}`,
        toTier,
        0
      );

      toast.success(`Your plan will change to ${toTierName} on ${changeAt.toLocaleDateString()}`);
      await fetchSubscription();
      return { success: true, changeAt };
    } catch (error: any) {
      toast.error('Failed to schedule downgrade');
      return { success: false, error: error.message };
    }
  }, [user?.id, subscription, fetchSubscription, logBillingEvent]);

  // Cancel scheduled downgrade
  const cancelScheduledDowngrade = useCallback(async () => {
    if (!user?.id || !subscription) return { success: false, error: 'Not authenticated' };

    try {
      const { error } = await supabase
        .from('user_subscriptions' as any)
        .update({
          scheduled_tier: null,
          scheduled_change_at: null,
        })
        .eq('user_id', user.id);

      if (error) throw error;

      await logBillingEvent(
        'downgrade_cancelled',
        `Cancelled scheduled downgrade, staying on ${TIER_PRICING[subscription.tier].name}`,
        subscription.tier,
        0
      );

      toast.success('Scheduled change cancelled. You\'ll stay on your current plan.');
      await fetchSubscription();
      return { success: true };
    } catch (error: any) {
      toast.error('Failed to cancel scheduled change');
      return { success: false, error: error.message };
    }
  }, [user?.id, subscription, fetchSubscription, logBillingEvent]);

  // Cancel subscription immediately (reverts to free)
  const cancelSubscription = useCallback(async (reason?: string, feedback?: string) => {
    if (!user?.id) return { success: false, error: 'Not authenticated' };

    const previousTier = subscription?.tier;

    try {
      const { error } = await supabase
        .from('user_subscriptions' as any)
        .update({
          tier: 'free',
          status: 'cancelled',
          trial_ends_at: null,
          current_period_ends_at: null,
          scheduled_tier: null,
          scheduled_change_at: null,
        })
        .eq('user_id', user.id);

      if (error) throw error;

      // Log billing event
      await logBillingEvent(
        'subscription_cancelled',
        `Cancelled ${previousTier === 'pro' ? 'Pro Agent' : previousTier === 'agency' ? 'Agency' : ''} subscription${reason ? ` - Reason: ${reason}` : ''}`,
        'free',
        0
      );

      await fetchSubscription();
      return { success: true };
    } catch (error: any) {
      toast.error('Failed to cancel subscription');
      return { success: false, error: error.message };
    }
  }, [user?.id, subscription?.tier, fetchSubscription, logBillingEvent]);

  // Pause subscription (set status to cancelled but keep tier for later resume)
  const pauseSubscription = useCallback(async (durationMonths: number = 1) => {
    if (!user?.id) return { success: false, error: 'Not authenticated' };

    const resumeDate = new Date();
    resumeDate.setMonth(resumeDate.getMonth() + durationMonths);

    try {
      const { error } = await supabase
        .from('user_subscriptions' as any)
        .update({
          status: 'cancelled',
          current_period_ends_at: resumeDate.toISOString(),
        })
        .eq('user_id', user.id);

      if (error) throw error;

      // Log billing event
      await logBillingEvent(
        'subscription_paused',
        `Paused subscription for ${durationMonths} month(s)`,
        subscription?.tier,
        0
      );

      await fetchSubscription();
      return { success: true, resumeDate };
    } catch (error: any) {
      toast.error('Failed to pause subscription');
      return { success: false, error: error.message };
    }
  }, [user?.id, subscription?.tier, fetchSubscription, logBillingEvent]);

  // Reactivate a cancelled subscription - no trial for reactivation, must pay
  const reactivateSubscription = useCallback(async (tier: 'pro' | 'agency') => {
    if (!user?.id) return { success: false, error: 'Not authenticated' };

    // Reactivation does not grant a new trial - user must pay
    try {
      const { error } = await supabase
        .from('user_subscriptions' as any)
        .update({
          tier,
          status: 'active',
          trial_ends_at: null,
          current_period_ends_at: null,
          scheduled_tier: null,
          scheduled_change_at: null,
        })
        .eq('user_id', user.id);

      if (error) throw error;

      // Log billing event
      await logBillingEvent(
        'subscription_reactivated',
        `Reactivated ${tier === 'pro' ? 'Pro Agent' : 'Agency'} subscription`,
        tier,
        TIER_PRICING[tier].monthly
      );

      toast.success(`Welcome back! Your ${tier === 'pro' ? 'Pro' : 'Agency'} subscription is now active.`);
      await fetchSubscription();
      return { success: true };
    } catch (error: any) {
      toast.error('Failed to reactivate subscription');
      return { success: false, error: error.message };
    }
  }, [user?.id, fetchSubscription, logBillingEvent]);

  // Check if user has scheduled downgrade
  const hasScheduledDowngrade = useCallback(() => {
    if (!subscription) return false;
    return !!subscription.scheduled_tier && !!subscription.scheduled_change_at;
  }, [subscription]);

  // Get scheduled downgrade info
  const getScheduledDowngrade = useCallback(() => {
    if (!subscription?.scheduled_tier || !subscription?.scheduled_change_at) return null;
    return {
      toTier: subscription.scheduled_tier as SubscriptionTier,
      changeAt: new Date(subscription.scheduled_change_at),
      tierName: TIER_PRICING[subscription.scheduled_tier as SubscriptionTier]?.name || subscription.scheduled_tier,
    };
  }, [subscription]);

  // Get effective tier (current tier user has access to)
  const getEffectiveTier = useCallback((): SubscriptionTier => {
    // Demo/tester account always has agency tier
    if (isDemoAccount(user?.email)) return 'agency';
    
    if (!subscription) return 'free';
    
    // If cancelled without active period, return free
    if (subscription.status === 'cancelled' && !subscription.current_period_ends_at) {
      return 'free';
    }
    
    // If in active period (even if downgrade scheduled), return current tier
    if (subscription.current_period_ends_at) {
      const periodEnd = new Date(subscription.current_period_ends_at);
      if (periodEnd > new Date()) {
        return subscription.tier;
      }
    }
    
    // If trialing, return current tier
    if (subscription.status === 'trialing' && subscription.trial_ends_at) {
      const trialEnd = new Date(subscription.trial_ends_at);
      if (trialEnd > new Date()) {
        return subscription.tier;
      }
    }
    
    // If active, return current tier
    if (subscription.status === 'active') {
      return subscription.tier;
    }
    
    return subscription.tier;
  }, [subscription, user?.email]);

  // Get days until plan change
  const getDaysUntilPlanChange = useCallback(() => {
    if (!subscription?.scheduled_change_at) return 0;
    const changeDate = new Date(subscription.scheduled_change_at);
    const now = new Date();
    const diffMs = changeDate.getTime() - now.getTime();
    return Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
  }, [subscription]);

  const hasFullAccess = useCallback(() => {
    // Demo/tester account always has full access
    if (isDemoAccount(user?.email)) return true;
    
    if (!subscription) return false;
    
    // Active paid subscription
    if (subscription.status === 'active') return true;
    
    // Trialing with valid trial period
    if (subscription.status === 'trialing' && subscription.trial_ends_at) {
      return new Date(subscription.trial_ends_at) > new Date();
    }
    
    // Has scheduled downgrade but still in paid period
    if (subscription.scheduled_tier && subscription.current_period_ends_at) {
      return new Date(subscription.current_period_ends_at) > new Date();
    }
    
    return false;
  }, [subscription, user?.email]);

  // Check if trial has expired
  const isTrialExpired = useCallback(() => {
    if (!subscription) return false;
    if (subscription.status !== 'trialing') return false;
    if (!subscription.trial_ends_at) return false;
    
    return new Date(subscription.trial_ends_at) <= new Date();
  }, [subscription]);

  // Check if user needs to pay (trial expired or cancelled and not on free tier with remaining posts)
  const needsPayment = useCallback(() => {
    if (!subscription) return false;
    
    // If trial has expired, user needs to pay
    if (subscription.status === 'trialing' && subscription.trial_ends_at) {
      if (new Date(subscription.trial_ends_at) <= new Date()) {
        return true;
      }
    }
    
    // If subscription is expired status, user needs to pay
    if (subscription.status === 'expired') {
      return true;
    }
    
    // If user was on a paid tier but cancelled and period ended
    if (subscription.status === 'cancelled' && subscription.tier !== 'free') {
      if (!subscription.current_period_ends_at) return true;
      if (new Date(subscription.current_period_ends_at) <= new Date()) {
        return true;
      }
    }
    
    return false;
  }, [subscription]);

  // Get days remaining in trial
  const getTrialDaysRemaining = useCallback(() => {
    if (!subscription?.trial_ends_at) return 0;
    if (subscription.status !== 'trialing') return 0;
    
    const now = new Date();
    const trialEnd = new Date(subscription.trial_ends_at);
    const diffMs = trialEnd.getTime() - now.getTime();
    const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
    
    return Math.max(0, diffDays);
  }, [subscription]);

  // Check feature access based on tier
  const canAccess = useCallback((requiredTier: SubscriptionTier) => {
    if (!subscription) return false;
    
    // If user has full access (active or valid trial), check tier level
    if (hasFullAccess()) {
      return TIER_LEVELS[getEffectiveTier()] >= TIER_LEVELS[requiredTier];
    }
    
    // Free tier only gets free features
    return requiredTier === 'free';
  }, [subscription, hasFullAccess, getEffectiveTier]);

  // Check if user can create more content (for free tier limits)
  const canCreateContent = useCallback(() => {
    // If user has full access, no limits
    if (hasFullAccess()) return true;
    
    // Free tier - check against limit
    return contentCreatedCount < FREE_TIER_LIMITS.maxContentCreated;
  }, [hasFullAccess, contentCreatedCount]);

  // Get remaining content creates for free tier
  const getRemainingContentCreates = useCallback(() => {
    if (hasFullAccess()) return Infinity;
    return Math.max(0, FREE_TIER_LIMITS.maxContentCreated - contentCreatedCount);
  }, [hasFullAccess, contentCreatedCount]);

  // Check if user can use multiple platforms (free tier = 1 platform only)
  const canUseMultiplePlatforms = useCallback(() => {
    return hasFullAccess();
  }, [hasFullAccess]);

  // Check if user can downgrade to a specific tier
  const canDowngradeTo = useCallback((tier: SubscriptionTier) => {
    if (!subscription) return false;
    return TIER_LEVELS[subscription.tier] > TIER_LEVELS[tier];
  }, [subscription]);

  // Check if user can upgrade to a specific tier
  const canUpgradeTo = useCallback((tier: SubscriptionTier) => {
    if (!subscription) return tier !== 'free';
    return TIER_LEVELS[subscription.tier] < TIER_LEVELS[tier];
  }, [subscription]);

  // Create Stripe checkout session for upgrade
  const createCheckoutSession = useCallback(async (
    tier: 'pro' | 'agency', 
    billingInterval: 'monthly' | 'yearly' = 'monthly',
    includeTrial: boolean = false
  ) => {
    if (!user?.id) return { success: false, error: 'Not authenticated' };

    try {
      const { data: sessionData } = await supabase.auth.getSession();
      if (!sessionData.session) {
        throw new Error('No active session');
      }

      const response = await supabase.functions.invoke('create-checkout-session', {
        body: { tier, billingInterval, includeTrial },
      });

      if (response.error) {
        throw new Error(response.error.message || 'Failed to create checkout session');
      }

      const { url } = response.data;
      if (url) {
        window.location.href = url;
        return { success: true };
      } else {
        throw new Error('No checkout URL returned');
      }
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to start checkout';
      toast.error(errorMessage);
      return { success: false, error: errorMessage };
    }
  }, [user?.id]);

  // Open Stripe customer portal for subscription management
  const openCustomerPortal = useCallback(async () => {
    if (!user?.id) return { success: false, error: 'Not authenticated' };

    try {
      const response = await supabase.functions.invoke('create-portal-session');

      if (response.error) {
        throw new Error(response.error.message || 'Failed to open billing portal');
      }

      const { url } = response.data;
      if (url) {
        window.location.href = url;
        return { success: true };
      } else {
        throw new Error('No portal URL returned');
      }
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to open billing portal';
      toast.error(errorMessage);
      return { success: false, error: errorMessage };
    }
  }, [user?.id]);

  useEffect(() => {
    fetchSubscription();
    fetchContentCount();
  }, [fetchSubscription, fetchContentCount]);

  // Listen for realtime updates
  useEffect(() => {
    if (!user?.id) return;

    const subscriptionChannel = supabase
      .channel('subscription-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'user_subscriptions',
          filter: `user_id=eq.${user.id}`,
        },
        () => {
          fetchSubscription();
        }
      )
      .subscribe();

    // Also listen for brain_events changes to update generation count
    const contentChannel = supabase
      .channel('generation-count-changes')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'brain_events',
          filter: `user_id=eq.${user.id}`,
        },
        () => {
          fetchContentCount();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(subscriptionChannel);
      supabase.removeChannel(contentChannel);
    };
  }, [user?.id, fetchSubscription, fetchContentCount]);

  return {
    subscription,
    loading,
    contentCreatedCount,
    startTrial,
    hasUsedTrial,
    scheduleDowngrade,
    cancelScheduledDowngrade,
    cancelSubscription,
    pauseSubscription,
    reactivateSubscription,
    createCheckoutSession,
    openCustomerPortal,
    hasFullAccess,
    hasScheduledDowngrade,
    getScheduledDowngrade,
    getEffectiveTier,
    getDaysUntilPlanChange,
    isTrialExpired,
    needsPayment,
    getTrialDaysRemaining,
    canAccess,
    canCreateContent,
    getRemainingContentCreates,
    canUseMultiplePlatforms,
    canDowngradeTo,
    canUpgradeTo,
    refetch: fetchSubscription,
    refetchContentCount: fetchContentCount,
    TIER_PRICING,
  };
}
