import { useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export type InsightType = 'frequency' | 'hooks' | 'distribution' | 'diversify' | 'celebrate';
export type InsightSeverity = 'info' | 'warning' | 'success';

export interface InsightReason {
  userValue: number;
  benchmarkValue: number;
  comparison: 'above' | 'below' | 'equal';
  metric: string;
}

export interface InsightCTA {
  label: string;
  action: string;
  route?: string;
}

export interface Insight {
  id: string;
  type: InsightType;
  severity: InsightSeverity;
  title: string;
  body: string;
  cta: InsightCTA;
  reason: InsightReason;
  priority: number;
}

export function useInsightTracking() {
  const { user } = useAuth();

  const trackEvent = useCallback(async (
    eventName: string,
    props: Record<string, unknown>
  ) => {
    if (!user?.id) return;

    try {
      await supabase.from('analytics_events').insert({
        user_id: user.id,
        event_name: eventName,
        event_props: {
          ...props,
          timestamp: new Date().toISOString(),
        },
      });
    } catch (error) {
      console.error('Failed to track insight event:', error);
    }
  }, [user?.id]);

  const trackInsightViewed = useCallback((insight: Insight) => {
    return trackEvent('insight_viewed', {
      insight_id: insight.id,
      insight_type: insight.type,
      severity: insight.severity,
      title: insight.title,
    });
  }, [trackEvent]);

  const trackInsightCtaClicked = useCallback((insight: Insight) => {
    return trackEvent('insight_cta_clicked', {
      insight_id: insight.id,
      insight_type: insight.type,
      cta_label: insight.cta.label,
      cta_action: insight.cta.action,
    });
  }, [trackEvent]);

  const trackInsightDismissed = useCallback((insight: Insight) => {
    return trackEvent('insight_dismissed', {
      insight_id: insight.id,
      insight_type: insight.type,
    });
  }, [trackEvent]);

  // Mark that user created content after seeing insight (call when posting)
  const trackPostCreatedAfterInsight = useCallback((insightId: string, insightType: InsightType) => {
    return trackEvent('post_created_after_insight', {
      insight_id: insightId,
      insight_type: insightType,
      hours_since_insight: 0, // Would be calculated from stored timestamp
    });
  }, [trackEvent]);

  return {
    trackInsightViewed,
    trackInsightCtaClicked,
    trackInsightDismissed,
    trackPostCreatedAfterInsight,
  };
}
