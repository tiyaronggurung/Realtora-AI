-- Create content templates table for storing AI inspiration templates
CREATE TABLE public.content_templates (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  category TEXT NOT NULL, -- 'property_listings', 'agent_branding', 'seasonal_holiday', 'engagement'
  subcategory TEXT, -- e.g., 'just_listed', 'open_house', 'sold', 'market_update', 'tips', etc.
  template_type TEXT NOT NULL DEFAULT 'image_style', -- 'image_style', 'caption', 'full_package'
  image_url TEXT, -- Reference image URL for style inspiration
  thumbnail_url TEXT, -- Smaller preview image
  style_keywords TEXT[], -- Keywords describing the style: ['modern', 'luxury', 'minimal']
  color_palette TEXT[], -- Hex colors used in the template
  example_caption TEXT, -- Example caption for reference
  example_hashtags TEXT[], -- Example hashtags
  layout_hints JSONB, -- Optional layout guidance for AI
  is_premium BOOLEAN DEFAULT false, -- For future: premium templates
  is_active BOOLEAN DEFAULT true,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create user template preferences to track which templates users like/use
CREATE TABLE public.user_template_preferences (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  template_id UUID REFERENCES public.content_templates(id) ON DELETE CASCADE,
  usage_count INTEGER DEFAULT 0,
  is_favorite BOOLEAN DEFAULT false,
  last_used_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id, template_id)
);

-- Enable RLS on both tables
ALTER TABLE public.content_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_template_preferences ENABLE ROW LEVEL SECURITY;

-- Templates are readable by all authenticated users (they're shared resources)
CREATE POLICY "Templates are viewable by authenticated users"
ON public.content_templates
FOR SELECT
TO authenticated
USING (is_active = true);

-- Only admins can manage templates (insert, update, delete)
CREATE POLICY "Admins can manage templates"
ON public.content_templates
FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role = 'admin'
  )
);

-- Users can view their own template preferences
CREATE POLICY "Users can view their own template preferences"
ON public.user_template_preferences
FOR SELECT
USING (auth.uid() = user_id);

-- Users can manage their own template preferences
CREATE POLICY "Users can manage their own template preferences"
ON public.user_template_preferences
FOR ALL
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- Create indexes for faster queries
CREATE INDEX idx_content_templates_category ON public.content_templates(category);
CREATE INDEX idx_content_templates_active ON public.content_templates(is_active);
CREATE INDEX idx_user_template_preferences_user ON public.user_template_preferences(user_id);
CREATE INDEX idx_user_template_preferences_template ON public.user_template_preferences(template_id);

-- Trigger for updated_at on content_templates
CREATE TRIGGER update_content_templates_updated_at
BEFORE UPDATE ON public.content_templates
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Trigger for updated_at on user_template_preferences
CREATE TRIGGER update_user_template_preferences_updated_at
BEFORE UPDATE ON public.user_template_preferences
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();