-- ============================================
-- REAL BENCHMARKS INFRASTRUCTURE (Mock Mode)
-- ============================================

-- 1. User Performance Daily Aggregates
-- Stores daily performance snapshots for each user
CREATE TABLE public.user_performance_daily (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  date DATE NOT NULL,
  views INTEGER NOT NULL DEFAULT 0,
  engagement_count INTEGER NOT NULL DEFAULT 0,
  engagement_rate NUMERIC(5,2) DEFAULT 0,
  dms INTEGER NOT NULL DEFAULT 0,
  posts_count INTEGER NOT NULL DEFAULT 0,
  followers_gained INTEGER NOT NULL DEFAULT 0,
  top_content_type TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id, date)
);

-- 2. Area Benchmarks - Aggregated stats by location
-- Stores computed averages for comparison
CREATE TABLE public.area_benchmarks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  area_type TEXT NOT NULL CHECK (area_type IN ('zipcode', 'city', 'state')),
  area_value TEXT NOT NULL,
  agent_count INTEGER NOT NULL DEFAULT 0,
  avg_views NUMERIC(10,2) NOT NULL DEFAULT 0,
  avg_engagement NUMERIC(5,2) NOT NULL DEFAULT 0,
  avg_posts_per_week NUMERIC(4,2) NOT NULL DEFAULT 0,
  top_content_type TEXT,
  sample_size INTEGER NOT NULL DEFAULT 0,
  period_days INTEGER NOT NULL DEFAULT 30,
  calculated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(area_type, area_value, period_days)
);

-- 3. User Performance Weekly Aggregates (for 7/30/90 day views)
CREATE TABLE public.user_performance_weekly (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  week_start DATE NOT NULL,
  total_views INTEGER NOT NULL DEFAULT 0,
  total_engagement INTEGER NOT NULL DEFAULT 0,
  avg_engagement_rate NUMERIC(5,2) DEFAULT 0,
  total_dms INTEGER NOT NULL DEFAULT 0,
  posts_count INTEGER NOT NULL DEFAULT 0,
  followers_gained INTEGER NOT NULL DEFAULT 0,
  top_post_id UUID,
  top_post_views INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id, week_start)
);

-- Enable RLS on all tables
ALTER TABLE public.user_performance_daily ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.area_benchmarks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_performance_weekly ENABLE ROW LEVEL SECURITY;

-- RLS Policies for user_performance_daily
CREATE POLICY "Users can view their own daily performance"
  ON public.user_performance_daily FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own daily performance"
  ON public.user_performance_daily FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own daily performance"
  ON public.user_performance_daily FOR UPDATE
  USING (auth.uid() = user_id);

-- RLS Policies for area_benchmarks (public read, admin write)
CREATE POLICY "Anyone can view area benchmarks"
  ON public.area_benchmarks FOR SELECT
  USING (true);

CREATE POLICY "Admins can manage area benchmarks"
  ON public.area_benchmarks FOR ALL
  USING (has_role(auth.uid(), 'admin'));

-- RLS Policies for user_performance_weekly
CREATE POLICY "Users can view their own weekly performance"
  ON public.user_performance_weekly FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own weekly performance"
  ON public.user_performance_weekly FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own weekly performance"
  ON public.user_performance_weekly FOR UPDATE
  USING (auth.uid() = user_id);

-- ============================================
-- AGGREGATION FUNCTIONS
-- ============================================

-- Function to aggregate user daily stats into weekly
CREATE OR REPLACE FUNCTION public.aggregate_user_weekly_stats(
  _user_id UUID,
  _week_start DATE
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _week_end DATE := _week_start + INTERVAL '6 days';
BEGIN
  INSERT INTO public.user_performance_weekly (
    user_id,
    week_start,
    total_views,
    total_engagement,
    avg_engagement_rate,
    total_dms,
    posts_count,
    followers_gained
  )
  SELECT
    _user_id,
    _week_start,
    COALESCE(SUM(views), 0),
    COALESCE(SUM(engagement_count), 0),
    COALESCE(AVG(engagement_rate), 0),
    COALESCE(SUM(dms), 0),
    COALESCE(SUM(posts_count), 0),
    COALESCE(SUM(followers_gained), 0)
  FROM public.user_performance_daily
  WHERE user_id = _user_id
    AND date >= _week_start
    AND date <= _week_end
  ON CONFLICT (user_id, week_start)
  DO UPDATE SET
    total_views = EXCLUDED.total_views,
    total_engagement = EXCLUDED.total_engagement,
    avg_engagement_rate = EXCLUDED.avg_engagement_rate,
    total_dms = EXCLUDED.total_dms,
    posts_count = EXCLUDED.posts_count,
    followers_gained = EXCLUDED.followers_gained;
END;
$$;

-- Function to compute area benchmarks from user data
CREATE OR REPLACE FUNCTION public.compute_area_benchmark(
  _area_type TEXT,
  _area_value TEXT,
  _period_days INTEGER DEFAULT 30
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _start_date DATE := CURRENT_DATE - (_period_days || ' days')::INTERVAL;
BEGIN
  INSERT INTO public.area_benchmarks (
    area_type,
    area_value,
    agent_count,
    avg_views,
    avg_engagement,
    avg_posts_per_week,
    sample_size,
    period_days,
    calculated_at
  )
  SELECT
    _area_type,
    _area_value,
    COUNT(DISTINCT upd.user_id),
    COALESCE(AVG(upd.views), 0),
    COALESCE(AVG(upd.engagement_rate), 0),
    COALESCE(SUM(upd.posts_count)::NUMERIC / NULLIF(COUNT(DISTINCT upd.user_id), 0) / (_period_days / 7.0), 0),
    COUNT(*),
    _period_days,
    now()
  FROM public.user_performance_daily upd
  JOIN public.profiles p ON p.user_id = upd.user_id
  WHERE upd.date >= _start_date
    AND (
      (_area_type = 'city' AND p.primary_city = _area_value)
      -- Can extend for zipcode/state when those fields exist
    )
  ON CONFLICT (area_type, area_value, period_days)
  DO UPDATE SET
    agent_count = EXCLUDED.agent_count,
    avg_views = EXCLUDED.avg_views,
    avg_engagement = EXCLUDED.avg_engagement,
    avg_posts_per_week = EXCLUDED.avg_posts_per_week,
    sample_size = EXCLUDED.sample_size,
    calculated_at = EXCLUDED.calculated_at;
END;
$$;

-- Function to get user stats for a period
CREATE OR REPLACE FUNCTION public.get_user_performance_stats(
  _user_id UUID,
  _period_days INTEGER DEFAULT 30
)
RETURNS TABLE (
  total_views BIGINT,
  avg_engagement_rate NUMERIC,
  total_dms BIGINT,
  posts_count BIGINT,
  followers_gained BIGINT,
  avg_posts_per_week NUMERIC
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _start_date DATE := CURRENT_DATE - (_period_days || ' days')::INTERVAL;
BEGIN
  RETURN QUERY
  SELECT
    COALESCE(SUM(upd.views), 0)::BIGINT,
    COALESCE(AVG(upd.engagement_rate), 0)::NUMERIC,
    COALESCE(SUM(upd.dms), 0)::BIGINT,
    COALESCE(SUM(upd.posts_count), 0)::BIGINT,
    COALESCE(SUM(upd.followers_gained), 0)::BIGINT,
    (COALESCE(SUM(upd.posts_count), 0)::NUMERIC / NULLIF(_period_days / 7.0, 0))::NUMERIC
  FROM public.user_performance_daily upd
  WHERE upd.user_id = _user_id
    AND upd.date >= _start_date;
END;
$$;

-- Insert initial config flag for benchmarks mode
INSERT INTO public.app_settings (key, value, updated_at)
VALUES ('benchmarks_mode', '"mock"'::jsonb, now())
ON CONFLICT (key) DO NOTHING;