-- Phase 4: Template Intelligence - Add scoring columns
-- Safe additive migration: nullable columns with defaults only

ALTER TABLE public.user_template_preferences
ADD COLUMN IF NOT EXISTS intent_scores jsonb DEFAULT '{}'::jsonb,
ADD COLUMN IF NOT EXISTS platform_scores jsonb DEFAULT '{}'::jsonb,
ADD COLUMN IF NOT EXISTS last_success_at timestamp with time zone;