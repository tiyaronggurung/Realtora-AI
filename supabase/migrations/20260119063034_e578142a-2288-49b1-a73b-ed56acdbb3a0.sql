-- Create table for storing user market research from onboarding
CREATE TABLE public.user_market_research (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  location TEXT,
  specialties TEXT[],
  market_snapshot TEXT,
  avg_home_price TEXT,
  hot_neighborhoods TEXT[],
  top_content_ideas TEXT[],
  competitor_insight TEXT,
  unique_angle TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id)
);

-- Enable Row Level Security
ALTER TABLE public.user_market_research ENABLE ROW LEVEL SECURITY;

-- Create policies for user access
CREATE POLICY "Users can view their own market research" 
ON public.user_market_research 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own market research" 
ON public.user_market_research 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own market research" 
ON public.user_market_research 
FOR UPDATE 
USING (auth.uid() = user_id);

-- Create trigger for automatic timestamp updates
CREATE TRIGGER update_user_market_research_updated_at
BEFORE UPDATE ON public.user_market_research
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();