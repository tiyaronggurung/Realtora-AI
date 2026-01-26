-- Add extended brand voice settings for realtors
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS cta_style text DEFAULT 'subtle',
ADD COLUMN IF NOT EXISTS sentence_length text DEFAULT 'mixed',
ADD COLUMN IF NOT EXISTS primary_city text,
ADD COLUMN IF NOT EXISTS hashtag_style text DEFAULT 'moderate',
ADD COLUMN IF NOT EXISTS hook_style text DEFAULT 'question',
ADD COLUMN IF NOT EXISTS content_focus text[] DEFAULT ARRAY['listings', 'market_updates', 'tips'];

-- Add comment for documentation
COMMENT ON COLUMN public.profiles.cta_style IS 'Call-to-action style: none, subtle, direct, urgent';
COMMENT ON COLUMN public.profiles.sentence_length IS 'Preferred sentence length: short, mixed, long';
COMMENT ON COLUMN public.profiles.primary_city IS 'Primary market/city for localized content';
COMMENT ON COLUMN public.profiles.hashtag_style IS 'Hashtag usage: none, minimal, moderate, heavy';
COMMENT ON COLUMN public.profiles.hook_style IS 'Hook style for posts: question, statistic, story, bold';
COMMENT ON COLUMN public.profiles.content_focus IS 'Primary content focus areas';