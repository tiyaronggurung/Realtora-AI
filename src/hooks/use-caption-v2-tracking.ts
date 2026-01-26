import { useCallback, useRef, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { isCaptionEngineV2Enabled, isCaptionStyleLearningEnabled } from '@/lib/feature-flags';

/**
 * Caption Engine V2 Tracking Hook
 * 
 * Tracks lightweight metrics for V2 vs Legacy caption comparison:
 * - caption_edit_rate: How often users edit AI-generated captions
 * - caption_regenerate_rate: How often users regenerate (skip) captions
 * - time_to_export: Time from generation complete to post/schedule/save action
 * 
 * Phase C additions:
 * - Consecutive regenerate tracking (penalty only after 2+ in a row)
 * - Cold-start stabilization (half-strength for first 5 exports)
 * - Learning weight calculation
 * 
 * All events use existing brain_events taxonomy with metadata.event_subtype
 * for backward compatibility.
 */

interface CaptionV2Session {
  generatedAt: number | null;
  engineVersion: 'v1' | 'v2';
  originalCaption: string | null;
  editCount: number;
  regenerateCount: number;
  consecutiveRegenerates: number; // Phase C: Track consecutive regenerates without export
}

// Cold-start threshold: first 5 exports use half-strength learning
const COLD_START_THRESHOLD = 5;

export function useCaptionV2Tracking() {
  const { user } = useAuth();
  const sessionRef = useRef<CaptionV2Session>({
    generatedAt: null,
    engineVersion: 'v1',
    originalCaption: null,
    editCount: 0,
    regenerateCount: 0,
    consecutiveRegenerates: 0,
  });

  // Track user's total export count for cold-start logic
  const exportCountRef = useRef<number | null>(null);

  // Fetch export count on mount (for cold-start calculation)
  useEffect(() => {
    const fetchExportCount = async () => {
      if (!user) return;
      
      try {
        const { count, error } = await supabase
          .from('brain_events')
          .select('*', { count: 'exact', head: true })
          .eq('user_id', user.id)
          .eq('metadata->>event_subtype', 'caption_v2_export');
        
        if (!error && count !== null) {
          exportCountRef.current = count;
        }
      } catch (err) {
        console.warn('[Caption V2 Tracking] Could not fetch export count:', err);
        exportCountRef.current = 0;
      }
    };

    fetchExportCount();
  }, [user]);

  // Reset session on mount
  useEffect(() => {
    sessionRef.current = {
      generatedAt: null,
      engineVersion: isCaptionEngineV2Enabled() ? 'v2' : 'v1',
      originalCaption: null,
      editCount: 0,
      regenerateCount: 0,
      consecutiveRegenerates: 0,
    };
  }, []);

  /**
   * Calculate learning weight based on action and context
   * Phase C: Includes consecutive regenerate penalty and cold-start multiplier
   */
  const calculateLearningWeight = useCallback((
    action: 'approve' | 'edit' | 'regenerate' | 'skip'
  ): number => {
    const exportCount = exportCountRef.current ?? 0;
    const consecutiveRegenerates = sessionRef.current.consecutiveRegenerates;
    
    // Cold-start multiplier: half strength for first 5 exports
    const coldStartMultiplier = exportCount < COLD_START_THRESHOLD ? 0.5 : 1.0;
    
    let baseWeight = 0;
    switch (action) {
      case 'approve': // Export with edit_count: 0
        baseWeight = 2;
        break;
      case 'edit': // Export with edit_count > 0
        baseWeight = 1;
        break;
      case 'skip': // Select alternative
        baseWeight = -0.5;
        break;
      case 'regenerate':
        // Penalty only applies after 2+ consecutive regenerates without export
        if (consecutiveRegenerates >= 2) {
          baseWeight = -1;
        } else {
          baseWeight = 0; // No penalty for exploration (first regenerate)
        }
        break;
    }

    return baseWeight * coldStartMultiplier;
  }, []);

  /**
   * Call when content generation completes
   * Starts the time_to_export timer
   * Resets consecutive regenerate counter (fresh content = fresh start)
   */
  const trackGenerationComplete = useCallback((caption: string) => {
    sessionRef.current = {
      generatedAt: Date.now(),
      engineVersion: isCaptionEngineV2Enabled() ? 'v2' : 'v1',
      originalCaption: caption,
      editCount: 0,
      regenerateCount: 0,
      consecutiveRegenerates: 0, // Reset on new generation
    };
  }, []);

  /**
   * Call when user edits the caption
   * Increments edit count for this session
   */
  const trackCaptionEdit = useCallback(() => {
    sessionRef.current.editCount += 1;
  }, []);

  /**
   * Call when user regenerates/skips content
   * Increments regenerate count and tracks consecutive regenerates
   */
  const trackRegenerate = useCallback(async () => {
    if (!user) return;

    sessionRef.current.regenerateCount += 1;
    sessionRef.current.consecutiveRegenerates += 1;

    const learningWeight = calculateLearningWeight('regenerate');

    // Log regenerate event with V2 context
    await supabase.from('brain_events').insert({
      user_id: user.id,
      event_type: 'SKIPPED',
      metadata: {
        event_subtype: 'caption_regenerate',
        engine_version: sessionRef.current.engineVersion,
        regenerate_count: sessionRef.current.regenerateCount,
        consecutive_regenerates: sessionRef.current.consecutiveRegenerates,
        learning_weight: learningWeight,
        cold_start_active: (exportCountRef.current ?? 0) < COLD_START_THRESHOLD,
        style_learning_enabled: isCaptionStyleLearningEnabled(),
      },
    });
  }, [user, calculateLearningWeight]);

  /**
   * Call when user selects an alternative (different content option)
   * Counts as a soft skip signal
   */
  const trackAlternativeSelected = useCallback(async () => {
    if (!user) return;

    // Selecting an alternative resets consecutive regenerates
    // (user found something they like, just not the first one)
    sessionRef.current.consecutiveRegenerates = 0;

    const learningWeight = calculateLearningWeight('skip');

    await supabase.from('brain_events').insert({
      user_id: user.id,
      event_type: 'SKIPPED',
      metadata: {
        event_subtype: 'caption_alternative_selected',
        engine_version: sessionRef.current.engineVersion,
        learning_weight: learningWeight,
        cold_start_active: (exportCountRef.current ?? 0) < COLD_START_THRESHOLD,
        style_learning_enabled: isCaptionStyleLearningEnabled(),
      },
    });
  }, [user, calculateLearningWeight]);

  /**
   * Call when user exports (posts, schedules, or saves)
   * Logs comprehensive session metrics and learning signals
   */
  const trackExport = useCallback(async (
    action: 'posted' | 'scheduled' | 'saved',
    finalCaption: string
  ) => {
    if (!user || !sessionRef.current.generatedAt) return;

    const timeToExportMs = Date.now() - sessionRef.current.generatedAt;
    const wasEdited = finalCaption !== sessionRef.current.originalCaption;
    const editCount = sessionRef.current.editCount;
    
    // Determine learning action type
    const learningAction = editCount === 0 ? 'approve' : 'edit';
    const learningWeight = calculateLearningWeight(learningAction);
    
    const exportCount = exportCountRef.current ?? 0;
    const isColdStart = exportCount < COLD_START_THRESHOLD;

    // Log comprehensive V2 tracking event
    await supabase.from('brain_events').insert({
      user_id: user.id,
      event_type: action === 'posted' ? 'POSTED' : action === 'scheduled' ? 'SCHEDULED' : 'APPROVED',
      metadata: {
        event_subtype: 'caption_v2_export',
        engine_version: sessionRef.current.engineVersion,
        time_to_export_ms: timeToExportMs,
        time_to_export_seconds: Math.round(timeToExportMs / 1000),
        was_edited: wasEdited,
        edit_count: editCount,
        regenerate_count: sessionRef.current.regenerateCount,
        action,
        // Phase C: Learning metrics
        learning_weight: learningWeight,
        learning_action: learningAction,
        cold_start_active: isColdStart,
        export_count: exportCount + 1, // This export
        style_learning_enabled: isCaptionStyleLearningEnabled(),
      },
    });

    // Increment local export count for cold-start tracking
    if (exportCountRef.current !== null) {
      exportCountRef.current += 1;
    }

    // Reset session after export
    sessionRef.current = {
      generatedAt: null,
      engineVersion: isCaptionEngineV2Enabled() ? 'v2' : 'v1',
      originalCaption: null,
      editCount: 0,
      regenerateCount: 0,
      consecutiveRegenerates: 0,
    };
  }, [user, calculateLearningWeight]);

  /**
   * Get current session metrics (for debugging/display)
   */
  const getSessionMetrics = useCallback(() => {
    const session = sessionRef.current;
    if (!session.generatedAt) return null;

    return {
      engineVersion: session.engineVersion,
      timeElapsedMs: Date.now() - session.generatedAt,
      editCount: session.editCount,
      regenerateCount: session.regenerateCount,
      consecutiveRegenerates: session.consecutiveRegenerates,
      exportCount: exportCountRef.current,
      coldStartActive: (exportCountRef.current ?? 0) < COLD_START_THRESHOLD,
    };
  }, []);

  return {
    trackGenerationComplete,
    trackCaptionEdit,
    trackRegenerate,
    trackAlternativeSelected,
    trackExport,
    getSessionMetrics,
  };
}