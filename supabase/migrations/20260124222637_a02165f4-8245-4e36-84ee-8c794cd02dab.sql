-- =============================================
-- RealTora Listings & Content Lifecycle System
-- =============================================

-- 1. Create listings table for property tracking
CREATE TABLE public.listings (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  address TEXT NOT NULL,
  city TEXT,
  state TEXT,
  zip_code TEXT,
  price NUMERIC,
  bedrooms INTEGER,
  bathrooms NUMERIC,
  square_feet INTEGER,
  listing_status TEXT NOT NULL DEFAULT 'active' CHECK (listing_status IN ('active', 'pending', 'sold', 'expired', 'withdrawn')),
  days_on_market INTEGER DEFAULT 0,
  open_house_date TIMESTAMP WITH TIME ZONE,
  listing_date TIMESTAMP WITH TIME ZONE DEFAULT now(),
  mls_number TEXT,
  photos TEXT[] DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- 2. Create listing_ideas table for context-aware suggestions
CREATE TABLE public.listing_ideas (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  listing_id UUID REFERENCES public.listings(id) ON DELETE CASCADE,
  idea_type TEXT NOT NULL CHECK (idea_type IN ('new_listing', 'price_drop', 'open_house', 'days_on_market', 'just_sold', 'market_update')),
  title TEXT NOT NULL,
  description TEXT,
  suggested_video_type TEXT DEFAULT 'reel',
  suggested_cta TEXT,
  priority INTEGER DEFAULT 50,
  is_used BOOLEAN DEFAULT false,
  expires_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- 3. Add lifecycle and ROI fields to video_jobs
ALTER TABLE public.video_jobs 
  ADD COLUMN IF NOT EXISTS lifecycle_state TEXT DEFAULT 'drafted' CHECK (lifecycle_state IN ('drafted', 'exported', 'reused', 'archived')),
  ADD COLUMN IF NOT EXISTS listing_id UUID REFERENCES public.listings(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS cta_clicks INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS reuse_count INTEGER DEFAULT 0;

-- 4. Add agent_type and default_cta to profiles
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS agent_type TEXT DEFAULT 'listing' CHECK (agent_type IN ('listing', 'buyer', 'new', 'team_lead')),
  ADD COLUMN IF NOT EXISTS default_cta TEXT DEFAULT 'schedule_tour';

-- 5. Enable RLS on new tables
ALTER TABLE public.listings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.listing_ideas ENABLE ROW LEVEL SECURITY;

-- 6. RLS Policies for listings
CREATE POLICY "Users can view their own listings"
  ON public.listings FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own listings"
  ON public.listings FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own listings"
  ON public.listings FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own listings"
  ON public.listings FOR DELETE
  USING (auth.uid() = user_id);

-- 7. RLS Policies for listing_ideas
CREATE POLICY "Users can view their own listing ideas"
  ON public.listing_ideas FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own listing ideas"
  ON public.listing_ideas FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own listing ideas"
  ON public.listing_ideas FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own listing ideas"
  ON public.listing_ideas FOR DELETE
  USING (auth.uid() = user_id);

-- 8. Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_listings_user_id ON public.listings(user_id);
CREATE INDEX IF NOT EXISTS idx_listings_status ON public.listings(listing_status);
CREATE INDEX IF NOT EXISTS idx_listing_ideas_user_id ON public.listing_ideas(user_id);
CREATE INDEX IF NOT EXISTS idx_listing_ideas_listing_id ON public.listing_ideas(listing_id);
CREATE INDEX IF NOT EXISTS idx_video_jobs_listing_id ON public.video_jobs(listing_id);
CREATE INDEX IF NOT EXISTS idx_video_jobs_lifecycle ON public.video_jobs(lifecycle_state);

-- 9. Create trigger for updated_at on listings
CREATE TRIGGER update_listings_updated_at
  BEFORE UPDATE ON public.listings
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();