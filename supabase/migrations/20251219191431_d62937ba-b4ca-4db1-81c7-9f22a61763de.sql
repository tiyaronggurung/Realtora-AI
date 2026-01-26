-- Add caption style columns to brain_profile table
ALTER TABLE public.brain_profile
ADD COLUMN IF NOT EXISTS caption_format text DEFAULT 'spaced' CHECK (caption_format IN ('spaced', 'continuous', 'mixed')),
ADD COLUMN IF NOT EXISTS caption_length text DEFAULT 'medium' CHECK (caption_length IN ('short', 'medium', 'long', 'very_long')),
ADD COLUMN IF NOT EXISTS platform_style text DEFAULT 'instagram' CHECK (platform_style IN ('instagram', 'facebook', 'linkedin', 'tiktok', 'universal')),
ADD COLUMN IF NOT EXISTS line_breaks integer DEFAULT 2 CHECK (line_breaks >= 0 AND line_breaks <= 5),
ADD COLUMN IF NOT EXISTS hashtag_count integer DEFAULT 7 CHECK (hashtag_count >= 0 AND hashtag_count <= 30),
ADD COLUMN IF NOT EXISTS include_hook boolean DEFAULT true,
ADD COLUMN IF NOT EXISTS include_cta boolean DEFAULT true,
ADD COLUMN IF NOT EXISTS include_emojis_in_text boolean DEFAULT true;