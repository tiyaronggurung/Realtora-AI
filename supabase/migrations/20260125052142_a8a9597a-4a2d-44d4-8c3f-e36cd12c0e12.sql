-- Extend ai_reels_usage with new columns for productized AI Reels
ALTER TABLE public.ai_reels_usage 
ADD COLUMN IF NOT EXISTS preset_id text,
ADD COLUMN IF NOT EXISTS export_preset text DEFAULT 'reels',
ADD COLUMN IF NOT EXISTS title text,
ADD COLUMN IF NOT EXISTS mp4_media_id uuid,
ADD COLUMN IF NOT EXISTS library_media_id uuid,
ADD COLUMN IF NOT EXISTS publish_kit_media_id uuid,
ADD COLUMN IF NOT EXISTS lead_page_slug text,
ADD COLUMN IF NOT EXISTS status_updated_at timestamp with time zone DEFAULT now();

-- Add index for faster history queries
CREATE INDEX IF NOT EXISTS idx_ai_reels_usage_user_status 
ON public.ai_reels_usage(user_id, status, created_at DESC);

-- Add index for status polling
CREATE INDEX IF NOT EXISTS idx_ai_reels_usage_pending 
ON public.ai_reels_usage(status) WHERE status IN ('pending', 'processing');

-- Update trigger to track status changes
CREATE OR REPLACE FUNCTION public.update_ai_reels_status_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  IF OLD.status IS DISTINCT FROM NEW.status THEN
    NEW.status_updated_at = now();
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

DROP TRIGGER IF EXISTS ai_reels_status_change ON public.ai_reels_usage;
CREATE TRIGGER ai_reels_status_change
BEFORE UPDATE ON public.ai_reels_usage
FOR EACH ROW
EXECUTE FUNCTION public.update_ai_reels_status_timestamp();