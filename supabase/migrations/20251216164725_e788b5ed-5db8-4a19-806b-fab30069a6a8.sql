-- Power-Up Definitions table (stores available power-ups)
CREATE TABLE public.power_up_definitions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  icon TEXT NOT NULL,
  tier TEXT NOT NULL CHECK (tier IN ('basic', 'smart', 'multi-step')),
  action_type TEXT NOT NULL,
  config JSONB DEFAULT '{}'::jsonb,
  sort_order INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Power-Ups Usage table (tracks user usage)
CREATE TABLE public.power_ups_usage (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  power_up_id UUID NOT NULL REFERENCES public.power_up_definitions(id) ON DELETE CASCADE,
  input_data JSONB DEFAULT '{}'::jsonb,
  output_data JSONB DEFAULT '{}'::jsonb,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'running', 'completed', 'failed')),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  completed_at TIMESTAMP WITH TIME ZONE
);

-- Enable RLS
ALTER TABLE public.power_up_definitions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.power_ups_usage ENABLE ROW LEVEL SECURITY;

-- RLS for power_up_definitions (readable by all authenticated users)
CREATE POLICY "Authenticated users can view active power-ups"
ON public.power_up_definitions FOR SELECT
USING (is_active = true);

-- RLS for power_ups_usage (users can only access their own)
CREATE POLICY "Users can view their own usage"
ON public.power_ups_usage FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own usage"
ON public.power_ups_usage FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own usage"
ON public.power_ups_usage FOR UPDATE
USING (auth.uid() = user_id);

-- Seed initial power-up definitions
INSERT INTO public.power_up_definitions (name, description, icon, tier, action_type, sort_order, config) VALUES
-- Basic tier
('Just Sold Post', 'Create a celebration post for a recently sold property', 'PartyPopper', 'basic', 'just_sold', 1, '{"contentType": "image"}'),
('New Listing Post', 'Announce a new property listing', 'Home', 'basic', 'new_listing', 2, '{"contentType": "image"}'),
('Open House Invite', 'Create an open house announcement', 'DoorOpen', 'basic', 'open_house', 3, '{"contentType": "image"}'),
('Price Drop Alert', 'Announce a price reduction', 'TrendingDown', 'basic', 'price_drop', 4, '{"contentType": "image"}'),
-- Smart tier
('Market Update', 'AI-generated local market insights', 'BarChart3', 'smart', 'market_update', 5, '{"requiresAI": true}'),
('Neighborhood Spotlight', 'Highlight a neighborhood with AI insights', 'MapPin', 'smart', 'neighborhood', 6, '{"requiresAI": true}'),
('Buyer Tips', 'Generate helpful tips for home buyers', 'Lightbulb', 'smart', 'buyer_tips', 7, '{"requiresAI": true}'),
('Seller Tips', 'Generate helpful tips for home sellers', 'BadgeDollarSign', 'smart', 'seller_tips', 8, '{"requiresAI": true}'),
-- Multi-step tier
('Weekly Content Pack', 'Generate a week of content at once', 'Calendar', 'multi-step', 'weekly_pack', 9, '{"steps": 7, "requiresAI": true}'),
('Listing Launch Kit', 'Complete marketing kit for a new listing', 'Rocket', 'multi-step', 'listing_kit', 10, '{"steps": 5, "requiresAI": true}');