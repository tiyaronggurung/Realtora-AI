-- Feature flags table for server-side gating
CREATE TABLE public.feature_flags (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  ai_video_lite_enabled BOOLEAN NOT NULL DEFAULT false,
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.feature_flags ENABLE ROW LEVEL SECURITY;

-- Users can read their own flags
CREATE POLICY "Users can read own feature flags"
  ON public.feature_flags FOR SELECT
  USING (auth.uid() = user_id);

-- Only admins can update flags
CREATE POLICY "Admins can manage feature flags"
  ON public.feature_flags FOR ALL
  USING (public.has_role(auth.uid(), 'admin'));

-- Beta requests table
CREATE TABLE public.beta_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  feature_name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  requested_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  reviewed_at TIMESTAMP WITH TIME ZONE,
  reviewed_by UUID,
  notes TEXT
);

-- Enable RLS
ALTER TABLE public.beta_requests ENABLE ROW LEVEL SECURITY;

-- Users can create and read their own requests
CREATE POLICY "Users can create beta requests"
  ON public.beta_requests FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can read own beta requests"
  ON public.beta_requests FOR SELECT
  USING (auth.uid() = user_id);

-- Admins can manage all requests
CREATE POLICY "Admins can manage beta requests"
  ON public.beta_requests FOR ALL
  USING (public.has_role(auth.uid(), 'admin'));

-- Usage limits table (plan-based)
CREATE TABLE public.usage_limits (
  plan TEXT PRIMARY KEY,
  daily_mp4_limit INTEGER NOT NULL DEFAULT 5,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Insert default limits
INSERT INTO public.usage_limits (plan, daily_mp4_limit) VALUES
  ('free', 3),
  ('pro', 25),
  ('agency', 100);

-- Allow public read for limits (no sensitive data)
ALTER TABLE public.usage_limits ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read usage limits"
  ON public.usage_limits FOR SELECT
  USING (true);

-- Analytics events table
CREATE TABLE public.analytics_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  event_name TEXT NOT NULL,
  event_props JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.analytics_events ENABLE ROW LEVEL SECURITY;

-- Users can insert their own events
CREATE POLICY "Users can insert own analytics events"
  ON public.analytics_events FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Admins can read all events
CREATE POLICY "Admins can read all analytics events"
  ON public.analytics_events FOR SELECT
  USING (public.has_role(auth.uid(), 'admin'));

-- Index for analytics queries
CREATE INDEX idx_analytics_events_user_created ON public.analytics_events(user_id, created_at DESC);
CREATE INDEX idx_analytics_events_name_created ON public.analytics_events(event_name, created_at DESC);
CREATE INDEX idx_video_jobs_user_status_created ON public.video_jobs(user_id, status, created_at DESC);