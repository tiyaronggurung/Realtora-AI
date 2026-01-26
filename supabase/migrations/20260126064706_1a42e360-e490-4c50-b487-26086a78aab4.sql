-- Make get_insight_analytics admin-only by adding role check
CREATE OR REPLACE FUNCTION public.get_insight_analytics(_days integer DEFAULT 30)
RETURNS TABLE(
  tip_type text,
  impressions bigint,
  cta_clicks bigint,
  dismissals bigint,
  posts_after_insight bigint,
  ctr numeric,
  dismiss_rate numeric,
  conversion_rate numeric
)
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _start_date TIMESTAMP WITH TIME ZONE := NOW() - (_days || ' days')::INTERVAL;
BEGIN
  -- Admin-only check
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Access denied: admin role required';
  END IF;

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