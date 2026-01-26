-- =====================================================
-- User Tip Preferences Table for Cooldown + Snooze System
-- =====================================================

CREATE TABLE public.user_tip_preferences (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  tip_type TEXT NOT NULL,
  last_shown_at TIMESTAMP WITH TIME ZONE,
  snoozed_until TIMESTAMP WITH TIME ZONE,
  dismissed_count INTEGER NOT NULL DEFAULT 0,
  cta_clicked_count INTEGER NOT NULL DEFAULT 0,
  cooldown_days INTEGER NOT NULL DEFAULT 7,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id, tip_type)
);

-- Enable RLS
ALTER TABLE public.user_tip_preferences ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view their own tip preferences"
ON public.user_tip_preferences FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own tip preferences"
ON public.user_tip_preferences FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own tip preferences"
ON public.user_tip_preferences FOR UPDATE
USING (auth.uid() = user_id);

-- Create index for quick lookups
CREATE INDEX idx_user_tip_preferences_user_id ON public.user_tip_preferences(user_id);
CREATE INDEX idx_user_tip_preferences_tip_type ON public.user_tip_preferences(tip_type);

-- Add trigger for updated_at
CREATE TRIGGER update_user_tip_preferences_updated_at
  BEFORE UPDATE ON public.user_tip_preferences
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- =====================================================
-- Insight Analytics Aggregation View (for admin dashboard)
-- =====================================================

-- Function to get insight analytics summary
CREATE OR REPLACE FUNCTION public.get_insight_analytics(
  _days INTEGER DEFAULT 30
)
RETURNS TABLE(
  tip_type TEXT,
  impressions BIGINT,
  cta_clicks BIGINT,
  dismissals BIGINT,
  posts_after_insight BIGINT,
  ctr NUMERIC,
  dismiss_rate NUMERIC,
  conversion_rate NUMERIC
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _start_date TIMESTAMP WITH TIME ZONE := NOW() - (_days || ' days')::INTERVAL;
BEGIN
  RETURN QUERY
  WITH insight_events AS (
    SELECT 
      event_name,
      (event_props->>'insight_type')::TEXT as insight_type
    FROM public.analytics_events
    WHERE created_at >= _start_date
      AND event_name IN ('insight_viewed', 'insight_cta_clicked', 'insight_dismissed', 'post_created_after_insight')
  ),
  aggregated AS (
    SELECT
      insight_type,
      COUNT(*) FILTER (WHERE event_name = 'insight_viewed') as total_impressions,
      COUNT(*) FILTER (WHERE event_name = 'insight_cta_clicked') as total_cta_clicks,
      COUNT(*) FILTER (WHERE event_name = 'insight_dismissed') as total_dismissals,
      COUNT(*) FILTER (WHERE event_name = 'post_created_after_insight') as total_posts_after
    FROM insight_events
    WHERE insight_type IS NOT NULL
    GROUP BY insight_type
  )
  SELECT
    a.insight_type,
    a.total_impressions,
    a.total_cta_clicks,
    a.total_dismissals,
    a.total_posts_after,
    CASE WHEN a.total_impressions > 0 
      THEN ROUND((a.total_cta_clicks::NUMERIC / a.total_impressions) * 100, 2)
      ELSE 0 
    END,
    CASE WHEN a.total_impressions > 0 
      THEN ROUND((a.total_dismissals::NUMERIC / a.total_impressions) * 100, 2)
      ELSE 0 
    END,
    CASE WHEN a.total_impressions > 0 
      THEN ROUND((a.total_posts_after::NUMERIC / a.total_impressions) * 100, 2)
      ELSE 0 
    END
  FROM aggregated a
  ORDER BY a.total_impressions DESC;
END;
$$;