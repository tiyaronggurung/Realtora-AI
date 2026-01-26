-- Create quota overrides table for admin interventions
CREATE TABLE public.ai_reels_quota_overrides (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  delta integer NOT NULL DEFAULT 0,
  reason text NOT NULL,
  created_by uuid NOT NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  expires_at timestamp with time zone
);

-- Enable RLS
ALTER TABLE public.ai_reels_quota_overrides ENABLE ROW LEVEL SECURITY;

-- Only admins can manage quota overrides
CREATE POLICY "Admins can manage quota overrides"
  ON public.ai_reels_quota_overrides
  FOR ALL
  USING (public.has_role(auth.uid(), 'admin'));

-- Create index for efficient lookups
CREATE INDEX idx_ai_reels_quota_overrides_user_id ON public.ai_reels_quota_overrides(user_id);
CREATE INDEX idx_ai_reels_quota_overrides_expires_at ON public.ai_reels_quota_overrides(expires_at);