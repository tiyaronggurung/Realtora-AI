import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import type { InsightType } from '@/hooks/use-insight-tracking';

export interface TipPreference {
  tip_type: InsightType;
  last_shown_at: string | null;
  snoozed_until: string | null;
  dismissed_count: number;
  cta_clicked_count: number;
  cooldown_days: number;
}

interface UseTipPreferencesReturn {
  preferences: TipPreference[];
  loading: boolean;
  shouldShowTip: (tipType: InsightType) => boolean;
  snoozeTip: (tipType: InsightType, days?: number) => Promise<void>;
  dismissTip: (tipType: InsightType) => Promise<void>;
  recordCtaClick: (tipType: InsightType) => Promise<void>;
  recordTipViewed: (tipType: InsightType) => Promise<void>;
  clearSnooze: (tipType: InsightType) => Promise<void>;
}

// Cooldown bounds
const MIN_COOLDOWN_DAYS = 3;
const MAX_COOLDOWN_DAYS = 21;
const MAX_DISMISSED_COUNT = 10; // Cap to prevent unbounded growth

// Default cooldown in days per tip type (base values)
const DEFAULT_COOLDOWNS: Record<InsightType, number> = {
  frequency: 7,
  hooks: 5,
  distribution: 7,
  diversify: 14,
  celebrate: 3,
};

// Snooze duration in days
const DEFAULT_SNOOZE_DAYS = 7;

/**
 * Calculate cooldown with bounds: min(MAX, base + dismissed_count * 2)
 */
function calculateCooldown(baseCooldown: number, dismissedCount: number): number {
  const calculated = baseCooldown + dismissedCount * 2;
  return Math.max(MIN_COOLDOWN_DAYS, Math.min(MAX_COOLDOWN_DAYS, calculated));
}

export function useTipPreferences(): UseTipPreferencesReturn {
  const { user } = useAuth();
  const [preferences, setPreferences] = useState<TipPreference[]>([]);
  const [loading, setLoading] = useState(true);

  // Fetch preferences on mount
  useEffect(() => {
    if (!user?.id) {
      setPreferences([]);
      setLoading(false);
      return;
    }

    const fetchPreferences = async () => {
      try {
        const { data, error } = await supabase
          .from('user_tip_preferences')
          .select('tip_type, last_shown_at, snoozed_until, dismissed_count, cta_clicked_count, cooldown_days')
          .eq('user_id', user.id);

        if (error) throw error;
        
        setPreferences((data || []).map(d => ({
          tip_type: d.tip_type as InsightType,
          last_shown_at: d.last_shown_at,
          snoozed_until: d.snoozed_until,
          dismissed_count: d.dismissed_count,
          cta_clicked_count: d.cta_clicked_count,
          cooldown_days: d.cooldown_days,
        })));
      } catch (error) {
        console.error('Failed to fetch tip preferences:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchPreferences();
  }, [user?.id]);

  const shouldShowTip = useCallback((tipType: InsightType): boolean => {
    const pref = preferences.find(p => p.tip_type === tipType);
    const now = new Date();

    // No preference yet = show it
    if (!pref) return true;

    // Check if snoozed
    if (pref.snoozed_until) {
      const snoozeEnd = new Date(pref.snoozed_until);
      if (now < snoozeEnd) return false;
    }

    // Check cooldown
    if (pref.last_shown_at) {
      const lastShown = new Date(pref.last_shown_at);
      const cooldownMs = pref.cooldown_days * 24 * 60 * 60 * 1000;
      if (now.getTime() - lastShown.getTime() < cooldownMs) return false;
    }

    return true;
  }, [preferences]);

  const upsertPreference = useCallback(async (
    tipType: InsightType,
    updates: Partial<TipPreference>
  ) => {
    if (!user?.id) return;

    try {
      const existing = preferences.find(p => p.tip_type === tipType);
      
      if (existing) {
        // Update
        await supabase
          .from('user_tip_preferences')
          .update({
            ...updates,
            updated_at: new Date().toISOString(),
          })
          .eq('user_id', user.id)
          .eq('tip_type', tipType);
      } else {
        // Insert
        await supabase
          .from('user_tip_preferences')
          .insert({
            user_id: user.id,
            tip_type: tipType,
            cooldown_days: DEFAULT_COOLDOWNS[tipType] || 7,
            dismissed_count: 0,
            cta_clicked_count: 0,
            ...updates,
          });
      }

      // Refresh preferences
      const { data } = await supabase
        .from('user_tip_preferences')
        .select('tip_type, last_shown_at, snoozed_until, dismissed_count, cta_clicked_count, cooldown_days')
        .eq('user_id', user.id);

      if (data) {
        setPreferences(data.map(d => ({
          tip_type: d.tip_type as InsightType,
          last_shown_at: d.last_shown_at,
          snoozed_until: d.snoozed_until,
          dismissed_count: d.dismissed_count,
          cta_clicked_count: d.cta_clicked_count,
          cooldown_days: d.cooldown_days,
        })));
      }
    } catch (error) {
      console.error('Failed to upsert tip preference:', error);
    }
  }, [user?.id, preferences]);

  const snoozeTip = useCallback(async (tipType: InsightType, days: number = DEFAULT_SNOOZE_DAYS) => {
    const snoozeUntil = new Date();
    snoozeUntil.setDate(snoozeUntil.getDate() + days);
    
    await upsertPreference(tipType, {
      snoozed_until: snoozeUntil.toISOString(),
    });
  }, [upsertPreference]);

  const dismissTip = useCallback(async (tipType: InsightType) => {
    const existing = preferences.find(p => p.tip_type === tipType);
    // Cap dismissed_count to prevent unbounded growth
    const newCount = Math.min((existing?.dismissed_count || 0) + 1, MAX_DISMISSED_COUNT);
    
    // Calculate cooldown with proper bounds
    const baseCooldown = DEFAULT_COOLDOWNS[tipType] || 7;
    const newCooldown = calculateCooldown(baseCooldown, newCount);

    await upsertPreference(tipType, {
      dismissed_count: newCount,
      cooldown_days: newCooldown,
      last_shown_at: new Date().toISOString(),
    });
  }, [preferences, upsertPreference]);

  const recordCtaClick = useCallback(async (tipType: InsightType) => {
    const existing = preferences.find(p => p.tip_type === tipType);
    await upsertPreference(tipType, {
      cta_clicked_count: (existing?.cta_clicked_count || 0) + 1,
      last_shown_at: new Date().toISOString(),
    });
  }, [preferences, upsertPreference]);

  const recordTipViewed = useCallback(async (tipType: InsightType) => {
    await upsertPreference(tipType, {
      last_shown_at: new Date().toISOString(),
    });
  }, [upsertPreference]);

  const clearSnooze = useCallback(async (tipType: InsightType) => {
    await upsertPreference(tipType, {
      snoozed_until: null,
    });
  }, [upsertPreference]);

  return {
    preferences,
    loading,
    shouldShowTip,
    snoozeTip,
    dismissTip,
    recordCtaClick,
    recordTipViewed,
    clearSnooze,
  };
}
