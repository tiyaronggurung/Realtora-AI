-- Create table for user's pinned/favorite power-ups
CREATE TABLE public.power_up_favorites (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  power_up_id UUID NOT NULL REFERENCES public.power_up_definitions(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id, power_up_id)
);

-- Enable RLS
ALTER TABLE public.power_up_favorites ENABLE ROW LEVEL SECURITY;

-- Users can view their own favorites
CREATE POLICY "Users can view their own power-up favorites"
ON public.power_up_favorites
FOR SELECT
USING (auth.uid() = user_id);

-- Users can create their own favorites
CREATE POLICY "Users can create their own power-up favorites"
ON public.power_up_favorites
FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Users can delete their own favorites
CREATE POLICY "Users can delete their own power-up favorites"
ON public.power_up_favorites
FOR DELETE
USING (auth.uid() = user_id);