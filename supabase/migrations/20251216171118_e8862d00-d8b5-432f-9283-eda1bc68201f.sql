-- Brain Profile: stores learned brand/voice preferences
CREATE TABLE public.brain_profile (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  brand_tone TEXT DEFAULT 'professional',
  emoji_level INTEGER DEFAULT 1 CHECK (emoji_level >= 0 AND emoji_level <= 3),
  cta_style TEXT DEFAULT 'subtle',
  sentence_length TEXT DEFAULT 'medium' CHECK (sentence_length IN ('short', 'medium', 'long')),
  preferred_formats JSONB DEFAULT '{}',
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Brain Preferences: weighted learning for content types, power-ups, topics
CREATE TABLE public.brain_preferences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  key TEXT NOT NULL,
  weight FLOAT DEFAULT 0,
  count INTEGER DEFAULT 0,
  last_used_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id, key)
);

-- Brain Events: audit log of all learning signals
CREATE TABLE public.brain_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL CHECK (event_type IN ('GENERATED', 'EDITED', 'APPROVED', 'SCHEDULED', 'POSTED', 'SKIPPED')),
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Brain Performance: tracks engagement metrics per post
CREATE TABLE public.brain_performance (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  post_id UUID REFERENCES content_posts(id) ON DELETE SET NULL,
  platform TEXT NOT NULL,
  metrics JSONB DEFAULT '{}',
  engagement_score FLOAT DEFAULT 0,
  posted_at TIMESTAMPTZ DEFAULT now()
);

-- Brain Local Context: location-based intelligence
CREATE TABLE public.brain_local_context (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  city TEXT,
  zip_codes TEXT[] DEFAULT '{}',
  topics JSONB DEFAULT '{}',
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS on all brain tables
ALTER TABLE public.brain_profile ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.brain_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.brain_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.brain_performance ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.brain_local_context ENABLE ROW LEVEL SECURITY;

-- RLS Policies for brain_profile
CREATE POLICY "Users can view own brain profile" ON public.brain_profile FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create own brain profile" ON public.brain_profile FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own brain profile" ON public.brain_profile FOR UPDATE USING (auth.uid() = user_id);

-- RLS Policies for brain_preferences
CREATE POLICY "Users can view own brain preferences" ON public.brain_preferences FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create own brain preferences" ON public.brain_preferences FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own brain preferences" ON public.brain_preferences FOR UPDATE USING (auth.uid() = user_id);

-- RLS Policies for brain_events
CREATE POLICY "Users can view own brain events" ON public.brain_events FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create own brain events" ON public.brain_events FOR INSERT WITH CHECK (auth.uid() = user_id);

-- RLS Policies for brain_performance
CREATE POLICY "Users can view own brain performance" ON public.brain_performance FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create own brain performance" ON public.brain_performance FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own brain performance" ON public.brain_performance FOR UPDATE USING (auth.uid() = user_id);

-- RLS Policies for brain_local_context
CREATE POLICY "Users can view own brain local context" ON public.brain_local_context FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create own brain local context" ON public.brain_local_context FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own brain local context" ON public.brain_local_context FOR UPDATE USING (auth.uid() = user_id);

-- Triggers for updated_at
CREATE TRIGGER update_brain_profile_updated_at BEFORE UPDATE ON public.brain_profile FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_brain_local_context_updated_at BEFORE UPDATE ON public.brain_local_context FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Indexes for performance
CREATE INDEX idx_brain_preferences_user_key ON public.brain_preferences(user_id, key);
CREATE INDEX idx_brain_events_user_type ON public.brain_events(user_id, event_type);
CREATE INDEX idx_brain_events_created ON public.brain_events(created_at DESC);
CREATE INDEX idx_brain_performance_user ON public.brain_performance(user_id);