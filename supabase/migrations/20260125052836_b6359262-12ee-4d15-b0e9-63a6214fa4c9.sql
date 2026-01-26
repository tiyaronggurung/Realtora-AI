-- Add retry tracking columns for "Improve this Reel" feature
ALTER TABLE public.ai_reels_usage 
ADD COLUMN IF NOT EXISTS retry_count integer DEFAULT 0,
ADD COLUMN IF NOT EXISTS last_retry_at timestamp with time zone,
ADD COLUMN IF NOT EXISTS parent_reel_id uuid REFERENCES public.ai_reels_usage(id),
ADD COLUMN IF NOT EXISTS quality_score numeric,
ADD COLUMN IF NOT EXISTS quality_issues text[];

-- Index for finding retry chains
CREATE INDEX IF NOT EXISTS idx_ai_reels_usage_parent 
ON public.ai_reels_usage(parent_reel_id) WHERE parent_reel_id IS NOT NULL;