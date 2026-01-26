-- Create banner_config table for global banner settings
CREATE TABLE public.banner_config (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  enabled boolean NOT NULL DEFAULT true,
  emoji text NOT NULL DEFAULT '🎉',
  highlight text NOT NULL DEFAULT 'December Special:',
  message text NOT NULL DEFAULT '50% off Pro for first 3 months',
  show_spots boolean NOT NULL DEFAULT true,
  initial_spots integer NOT NULL DEFAULT 7,
  min_spots integer NOT NULL DEFAULT 3,
  gradient_preset text NOT NULL DEFAULT 'default',
  custom_gradient_from text NOT NULL DEFAULT '#8b5cf6',
  custom_gradient_via text NOT NULL DEFAULT '#ec4899',
  custom_gradient_to text NOT NULL DEFAULT '#8b5cf6',
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_by uuid REFERENCES auth.users(id)
);

-- Enable RLS
ALTER TABLE public.banner_config ENABLE ROW LEVEL SECURITY;

-- Anyone can read the banner config (public landing page needs this)
CREATE POLICY "Anyone can view banner config"
ON public.banner_config
FOR SELECT
USING (true);

-- Only admins can update banner config
CREATE POLICY "Admins can update banner config"
ON public.banner_config
FOR UPDATE
USING (has_role(auth.uid(), 'admin'));

-- Only admins can insert banner config
CREATE POLICY "Admins can insert banner config"
ON public.banner_config
FOR INSERT
WITH CHECK (has_role(auth.uid(), 'admin'));

-- Insert default config row
INSERT INTO public.banner_config (id) VALUES (gen_random_uuid());

-- Create trigger to update updated_at
CREATE TRIGGER update_banner_config_updated_at
BEFORE UPDATE ON public.banner_config
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();