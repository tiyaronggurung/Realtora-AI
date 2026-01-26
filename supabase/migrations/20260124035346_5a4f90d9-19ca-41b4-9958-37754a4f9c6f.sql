-- Create video_lite_defaults table for per-agent settings
CREATE TABLE public.video_lite_defaults (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  settings JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.video_lite_defaults ENABLE ROW LEVEL SECURITY;

-- Users can only access their own defaults
CREATE POLICY "Users can view their own defaults"
  ON public.video_lite_defaults FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own defaults"
  ON public.video_lite_defaults FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own defaults"
  ON public.video_lite_defaults FOR UPDATE
  USING (auth.uid() = user_id);

-- Add trigger for updated_at
CREATE TRIGGER update_video_lite_defaults_updated_at
  BEFORE UPDATE ON public.video_lite_defaults
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();