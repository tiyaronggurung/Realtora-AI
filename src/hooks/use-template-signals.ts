/**
 * Phase 4: Template Intelligence - Signal Recording Hook
 * Persists template signals to Supabase for cross-device consistency
 * Feature-flagged: TEMPLATE_INTELLIGENCE_ENABLED
 */

import { useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { isTemplateIntelligenceEnabled } from '@/lib/feature-flags';
import {
  TemplateSignal,
  SIGNAL_DELTAS,
  clamp0to100,
  normalizeIntentKey,
  normalizePlatformKey,
  ValidIntent,
  ValidPlatform,
} from '@/lib/template-intelligence';

interface RecordSignalParams {
  templateId: string;
  signal: TemplateSignal;
  intent?: string | null;
  platform?: string | null;
}

export function useTemplateSignals() {
  const { user } = useAuth();

  /**
   * Record a template signal and update scores in Supabase
   * Only runs when TEMPLATE_INTELLIGENCE_ENABLED is true
   */
  const recordSignal = useCallback(async ({
    templateId,
    signal,
    intent,
    platform,
  }: RecordSignalParams): Promise<boolean> => {
    // Guard: Feature flag check
    if (!isTemplateIntelligenceEnabled()) {
      console.log('[Template Signals] Feature flag disabled, skipping');
      return false;
    }

    // Guard: Auth check
    if (!user?.id) {
      console.log('[Template Signals] No user, skipping');
      return false;
    }

    // Validate intent and platform keys
    const validIntent = intent ? normalizeIntentKey(intent) : null;
    const validPlatform = platform ? normalizePlatformKey(platform) : null;

    try {
      // Fetch existing preference row
      const { data: existing, error: fetchError } = await supabase
        .from('user_template_preferences')
        .select('id, intent_scores, platform_scores, last_used_at, usage_count')
        .eq('user_id', user.id)
        .eq('template_id', templateId)
        .maybeSingle();

      if (fetchError) {
        console.error('[Template Signals] Fetch error:', fetchError);
        return false;
      }

      const delta = SIGNAL_DELTAS[signal];
      const now = new Date().toISOString();

      // Calculate new scores
      let newIntentScores = (existing?.intent_scores as Record<string, number>) || {};
      let newPlatformScores = (existing?.platform_scores as Record<string, number>) || {};

      if (validIntent) {
        const currentIntentScore = newIntentScores[validIntent] ?? 50;
        newIntentScores = {
          ...newIntentScores,
          [validIntent]: clamp0to100(currentIntentScore + delta),
        };
      }

      if (validPlatform) {
        const currentPlatformScore = newPlatformScores[validPlatform] ?? 50;
        newPlatformScores = {
          ...newPlatformScores,
          [validPlatform]: clamp0to100(currentPlatformScore + delta),
        };
      }

      // Determine if we should update last_success_at
      // Per spec: Only update on 'export' (download/copy/share) since we can't confirm actual posting
      const shouldUpdateSuccessAt = signal === 'export';

      // Build update payload
      const updatePayload: Record<string, unknown> = {
        intent_scores: newIntentScores,
        platform_scores: newPlatformScores,
        last_used_at: now,
        usage_count: (existing?.usage_count || 0) + 1,
        updated_at: now,
      };

      if (shouldUpdateSuccessAt) {
        updatePayload.last_success_at = now;
      }

      if (existing) {
        // Update existing row
        const { error: updateError } = await supabase
          .from('user_template_preferences')
          .update(updatePayload)
          .eq('id', existing.id);

        if (updateError) {
          console.error('[Template Signals] Update error:', updateError);
          return false;
        }
      } else {
        // Insert new row
        const { error: insertError } = await supabase
          .from('user_template_preferences')
          .insert({
            user_id: user.id,
            template_id: templateId,
            ...updatePayload,
          });

        if (insertError) {
          console.error('[Template Signals] Insert error:', insertError);
          return false;
        }
      }

      console.log('[Template Signals] Recorded:', { templateId, signal, validIntent, validPlatform, delta });
      return true;
    } catch (err) {
      console.error('[Template Signals] Unexpected error:', err);
      return false;
    }
  }, [user?.id]);

  /**
   * Record an 'approve' signal (user clicked Post Now)
   */
  const recordApprove = useCallback((templateId: string, intent?: string, platform?: string) => {
    return recordSignal({ templateId, signal: 'approve', intent, platform });
  }, [recordSignal]);

  /**
   * Record an 'edit' signal (user modified caption before action)
   */
  const recordEdit = useCallback((templateId: string, intent?: string, platform?: string) => {
    return recordSignal({ templateId, signal: 'edit', intent, platform });
  }, [recordSignal]);

  /**
   * Record an 'export' signal (user downloaded/copied/shared)
   * This also updates last_success_at since export is our "success" proxy
   */
  const recordExport = useCallback((templateId: string, intent?: string, platform?: string) => {
    return recordSignal({ templateId, signal: 'export', intent, platform });
  }, [recordSignal]);

  /**
   * Record a 'save_draft' signal (user saved for later)
   */
  const recordSaveDraft = useCallback((templateId: string, intent?: string, platform?: string) => {
    return recordSignal({ templateId, signal: 'save_draft', intent, platform });
  }, [recordSignal]);

  /**
   * Record a 'skip' signal (user rejected/skipped this option)
   */
  const recordSkip = useCallback((templateId: string, intent?: string, platform?: string) => {
    return recordSignal({ templateId, signal: 'skip', intent, platform });
  }, [recordSignal]);

  return {
    recordSignal,
    recordApprove,
    recordEdit,
    recordExport,
    recordSaveDraft,
    recordSkip,
  };
}
