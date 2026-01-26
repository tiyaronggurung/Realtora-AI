-- Add template_id to scheduled_posts to track which template was used
ALTER TABLE public.scheduled_posts
ADD COLUMN IF NOT EXISTS template_id UUID REFERENCES public.content_templates(id) ON DELETE SET NULL;

-- Add template_id to content_posts for historical tracking
ALTER TABLE public.content_posts
ADD COLUMN IF NOT EXISTS template_id UUID REFERENCES public.content_templates(id) ON DELETE SET NULL;

-- Add performance metrics to user_template_preferences
ALTER TABLE public.user_template_preferences
ADD COLUMN IF NOT EXISTS total_posts INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS avg_impact_score FLOAT DEFAULT 0,
ADD COLUMN IF NOT EXISTS successful_posts INTEGER DEFAULT 0;

-- Create index for faster template performance queries
CREATE INDEX IF NOT EXISTS idx_scheduled_posts_template ON public.scheduled_posts(template_id) WHERE template_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_content_posts_template ON public.content_posts(template_id) WHERE template_id IS NOT NULL;