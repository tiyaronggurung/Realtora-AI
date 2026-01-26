-- Create AI Reels usage tracking table
CREATE TABLE public.ai_reels_usage (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  luma_generation_id TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  input_image_url TEXT,
  output_video_url TEXT,
  prompt TEXT,
  duration_seconds INTEGER DEFAULT 5,
  error TEXT
);

-- Enable RLS
ALTER TABLE public.ai_reels_usage ENABLE ROW LEVEL SECURITY;

-- RLS policies
CREATE POLICY "Users can view their own AI reel usage"
ON public.ai_reels_usage
FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own AI reel usage"
ON public.ai_reels_usage
FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own AI reel usage"
ON public.ai_reels_usage
FOR UPDATE
USING (auth.uid() = user_id);

-- Index for efficient weekly usage queries
CREATE INDEX idx_ai_reels_usage_user_created ON public.ai_reels_usage (user_id, created_at DESC);