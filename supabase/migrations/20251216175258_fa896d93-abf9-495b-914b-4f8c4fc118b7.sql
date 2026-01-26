-- Add AI metadata column to media_library for intelligent tagging
ALTER TABLE public.media_library 
ADD COLUMN IF NOT EXISTS ai_metadata JSONB DEFAULT '{}'::jsonb;

-- Add index for efficient querying on AI metadata
CREATE INDEX IF NOT EXISTS idx_media_library_ai_metadata 
ON public.media_library USING GIN(ai_metadata);

-- Comment for documentation
COMMENT ON COLUMN public.media_library.ai_metadata IS 'AI-generated metadata: location_type (interior/exterior), room_type, orientation, people_present, quality_score, best_for_platforms, suggested_content_types';