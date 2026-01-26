-- Create saved_suggestions table
CREATE TABLE public.saved_suggestions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  hook TEXT NOT NULL,
  description TEXT,
  category TEXT,
  impact_score INTEGER,
  best_platform TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.saved_suggestions ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Users can view their own saved suggestions"
ON public.saved_suggestions
FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own saved suggestions"
ON public.saved_suggestions
FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own saved suggestions"
ON public.saved_suggestions
FOR DELETE
USING (auth.uid() = user_id);

-- Add index for faster queries
CREATE INDEX idx_saved_suggestions_user_id ON public.saved_suggestions(user_id);