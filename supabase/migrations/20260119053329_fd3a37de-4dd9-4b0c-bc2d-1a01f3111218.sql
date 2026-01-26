-- Create table for user's saved neighborhoods
CREATE TABLE public.user_neighborhoods (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  name TEXT NOT NULL,
  zip TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.user_neighborhoods ENABLE ROW LEVEL SECURITY;

-- Create policies for user access
CREATE POLICY "Users can view their own neighborhoods" 
ON public.user_neighborhoods 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own neighborhoods" 
ON public.user_neighborhoods 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own neighborhoods" 
ON public.user_neighborhoods 
FOR DELETE 
USING (auth.uid() = user_id);

-- Add index for faster lookups
CREATE INDEX idx_user_neighborhoods_user_id ON public.user_neighborhoods(user_id);

-- Add unique constraint to prevent duplicates
CREATE UNIQUE INDEX idx_user_neighborhoods_unique ON public.user_neighborhoods(user_id, zip);