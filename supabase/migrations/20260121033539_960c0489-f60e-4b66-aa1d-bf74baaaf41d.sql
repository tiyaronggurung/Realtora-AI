-- Create table for smart prompt suggestions that the AI brain learns from
CREATE TABLE public.brain_prompt_suggestions (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  category text NOT NULL, -- e.g., 'market', 'listing', 'tips', 'lifestyle', 'engagement'
  label text NOT NULL, -- Short display label
  emoji text NOT NULL,
  prompt text NOT NULL, -- The full prompt text
  keywords text[] DEFAULT '{}', -- Keywords for matching user expertise
  specialties text[] DEFAULT '{}', -- Matching specialties (luxury, first-time, etc.)
  trending_score integer DEFAULT 50, -- 0-100 trending score
  is_seasonal boolean DEFAULT false,
  season_months integer[] DEFAULT '{}', -- Which months this is relevant (1-12)
  is_active boolean DEFAULT true,
  sort_order integer DEFAULT 0,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.brain_prompt_suggestions ENABLE ROW LEVEL SECURITY;

-- Anyone can view active suggestions
CREATE POLICY "Anyone can view active prompt suggestions"
ON public.brain_prompt_suggestions
FOR SELECT
USING (is_active = true);

-- Create table for user-specific suggestion weights (learning)
CREATE TABLE public.user_prompt_preferences (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL,
  suggestion_id uuid REFERENCES public.brain_prompt_suggestions(id) ON DELETE CASCADE,
  weight double precision DEFAULT 0, -- Positive = user likes, negative = user skips
  usage_count integer DEFAULT 0,
  last_used_at timestamp with time zone,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE(user_id, suggestion_id)
);

-- Enable RLS
ALTER TABLE public.user_prompt_preferences ENABLE ROW LEVEL SECURITY;

-- Users can manage their own preferences
CREATE POLICY "Users can view own prompt preferences"
ON public.user_prompt_preferences FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can create own prompt preferences"
ON public.user_prompt_preferences FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own prompt preferences"
ON public.user_prompt_preferences FOR UPDATE
USING (auth.uid() = user_id);

-- Seed with 25+ smart suggestions across categories
INSERT INTO public.brain_prompt_suggestions (category, label, emoji, prompt, keywords, specialties, trending_score, is_seasonal, season_months, sort_order) VALUES
-- Market & Rates
('market', 'Interest Rates', '📉', 'Interest rates just dropped - what buyers need to know NOW', ARRAY['rates', 'mortgage', 'finance'], ARRAY['first-time buyers', 'investors'], 95, false, '{}', 1),
('market', 'Market Update', '📊', 'Your weekly market update: Here''s what''s happening in [area] real estate', ARRAY['market', 'trends', 'prices'], ARRAY['all'], 90, false, '{}', 2),
('market', 'Price Trends', '💰', 'Home prices in [neighborhood] just hit a new milestone - here''s why', ARRAY['prices', 'appreciation', 'value'], ARRAY['sellers', 'investors'], 85, false, '{}', 3),
('market', 'Inventory Alert', '🏘️', 'Low inventory alert: Why now is the time to list your home', ARRAY['inventory', 'sellers', 'timing'], ARRAY['sellers'], 80, false, '{}', 4),

-- Listings
('listing', 'New Listing', '🏡', 'Just listed: Stunning home that won''t last long', ARRAY['listing', 'new', 'property'], ARRAY['all'], 90, false, '{}', 5),
('listing', 'Just Sold', '🎉', 'How my client beat multiple offers and won their dream home', ARRAY['sold', 'success', 'closing'], ARRAY['all'], 85, false, '{}', 6),
('listing', 'Open House', '🚪', 'Open house this weekend - here''s what you''ll love about this home', ARRAY['open house', 'showing', 'tour'], ARRAY['all'], 80, false, '{}', 7),
('listing', 'Price Reduced', '🔥', 'Price just reduced on this incredible property - don''t miss out', ARRAY['price', 'reduced', 'deal'], ARRAY['buyers', 'investors'], 88, false, '{}', 8),
('listing', 'Under Contract', '✍️', 'This beauty is officially under contract - here''s how we made it happen', ARRAY['contract', 'pending', 'offer'], ARRAY['all'], 75, false, '{}', 9),

-- Buyer Tips
('tips', 'First-Time Buyers', '🔑', '3 mistakes first-time buyers make in today''s market', ARRAY['first-time', 'buyers', 'mistakes'], ARRAY['first-time buyers'], 92, false, '{}', 10),
('tips', 'Buyer Tips', '✅', 'Top 5 things to do before making an offer', ARRAY['tips', 'buyers', 'offer'], ARRAY['first-time buyers', 'buyers'], 88, false, '{}', 11),
('tips', 'Negotiation', '🤝', 'How to negotiate like a pro in a competitive market', ARRAY['negotiation', 'strategy', 'winning'], ARRAY['buyers'], 85, false, '{}', 12),
('tips', 'Pre-Approval', '💳', 'Why pre-approval is your secret weapon in today''s market', ARRAY['pre-approval', 'mortgage', 'finance'], ARRAY['first-time buyers'], 82, false, '{}', 13),
('tips', 'Home Inspection', '🔍', 'What to look for during a home inspection - don''t skip this!', ARRAY['inspection', 'due diligence', 'tips'], ARRAY['buyers', 'first-time buyers'], 78, false, '{}', 14),

-- Seller Tips
('tips', 'Staging Tips', '🎨', 'How to stage your home to sell fast and for top dollar', ARRAY['staging', 'selling', 'preparation'], ARRAY['sellers'], 85, false, '{}', 15),
('tips', 'Pricing Strategy', '📈', 'The pricing strategy that gets homes sold in record time', ARRAY['pricing', 'strategy', 'selling'], ARRAY['sellers'], 83, false, '{}', 16),
('tips', 'Curb Appeal', '🌿', 'Quick curb appeal fixes that add thousands to your home value', ARRAY['curb appeal', 'exterior', 'value'], ARRAY['sellers'], 80, false, '{}', 17),

-- Lifestyle & Community
('lifestyle', 'Neighborhood Spotlight', '📍', 'Hidden gems in [neighborhood] that locals love', ARRAY['neighborhood', 'community', 'local'], ARRAY['all'], 88, false, '{}', 18),
('lifestyle', 'Local Events', '🎪', 'This weekend in [area]: Events you don''t want to miss', ARRAY['events', 'community', 'local'], ARRAY['all'], 75, true, '{}', 19),
('lifestyle', 'Restaurant Guide', '🍽️', 'Best restaurants in [neighborhood] according to locals', ARRAY['restaurants', 'food', 'local'], ARRAY['all'], 72, false, '{}', 20),
('lifestyle', 'School District', '🎓', 'Why families are choosing [area] for its amazing schools', ARRAY['schools', 'education', 'families'], ARRAY['relocation', 'families'], 80, false, '{}', 21),

-- Engagement & Personal
('engagement', 'Behind the Scenes', '🎬', 'A day in the life of a real estate agent - you won''t believe this!', ARRAY['behind scenes', 'personal', 'day'], ARRAY['all'], 78, false, '{}', 22),
('engagement', 'Client Story', '❤️', 'This client''s journey to finding their perfect home will inspire you', ARRAY['client', 'story', 'testimonial'], ARRAY['all'], 85, false, '{}', 23),
('engagement', 'Market Myth', '🧠', 'Real estate myth busted: What everyone gets wrong about [topic]', ARRAY['myth', 'education', 'facts'], ARRAY['all'], 82, false, '{}', 24),
('engagement', 'Quick Tip', '💡', '60-second tip that could save you thousands on your next home', ARRAY['tip', 'quick', 'value'], ARRAY['all'], 88, false, '{}', 25),

-- Seasonal (Spring/Summer)
('seasonal', 'Spring Market', '🌸', 'Spring market is heating up - here''s what buyers need to know', ARRAY['spring', 'market', 'seasonal'], ARRAY['all'], 90, true, ARRAY[3, 4, 5], 26),
('seasonal', 'Summer Selling', '☀️', 'Why summer is the hottest time to sell your home', ARRAY['summer', 'selling', 'seasonal'], ARRAY['sellers'], 88, true, ARRAY[6, 7, 8], 27),

-- Seasonal (Fall/Winter)
('seasonal', 'Fall Buyers', '🍂', 'Why fall is the smart buyer''s secret season', ARRAY['fall', 'buyers', 'seasonal'], ARRAY['buyers'], 85, true, ARRAY[9, 10, 11], 28),
('seasonal', 'Holiday Tips', '🎄', 'Should you list during the holidays? The surprising answer', ARRAY['holiday', 'winter', 'selling'], ARRAY['sellers'], 80, true, ARRAY[11, 12, 1], 29),

-- Investment
('investment', 'Investment Tips', '📈', 'Why smart investors are buying in [area] right now', ARRAY['investment', 'roi', 'investors'], ARRAY['investors'], 85, false, '{}', 30),
('investment', 'Rental Market', '🏢', 'The rental market in [area] is exploding - here''s what you need to know', ARRAY['rental', 'investment', 'landlord'], ARRAY['investors'], 82, false, '{}', 31);

-- Create index for faster queries
CREATE INDEX idx_brain_prompt_suggestions_category ON public.brain_prompt_suggestions(category);
CREATE INDEX idx_brain_prompt_suggestions_active ON public.brain_prompt_suggestions(is_active, trending_score DESC);
CREATE INDEX idx_user_prompt_preferences_user ON public.user_prompt_preferences(user_id, weight DESC);