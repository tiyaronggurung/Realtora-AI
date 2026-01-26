-- Add posted_at timestamp, preferred_cover_position, and hook_id to ai_reels_usage
ALTER TABLE public.ai_reels_usage 
ADD COLUMN IF NOT EXISTS posted_at timestamp with time zone,
ADD COLUMN IF NOT EXISTS preferred_cover_position text DEFAULT 'middle',
ADD COLUMN IF NOT EXISTS hook_id text;

-- Add comment
COMMENT ON COLUMN public.ai_reels_usage.posted_at IS 'When the user marked this reel as posted';
COMMENT ON COLUMN public.ai_reels_usage.preferred_cover_position IS 'User preferred cover frame position: early, middle, or late';
COMMENT ON COLUMN public.ai_reels_usage.hook_id IS 'Real estate hook used for this reel prompt';