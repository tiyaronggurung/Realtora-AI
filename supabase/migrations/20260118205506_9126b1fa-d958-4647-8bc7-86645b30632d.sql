-- Create saved_content table for draft/saved AI-generated content
CREATE TABLE public.saved_content (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  hook TEXT,
  script TEXT,
  caption TEXT,
  hashtags TEXT[] DEFAULT '{}',
  impact_score INTEGER,
  media_url TEXT,
  content_type TEXT NOT NULL DEFAULT 'image',
  media_source TEXT,
  topic TEXT,
  platforms TEXT[] DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.saved_content ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "Users can view their own saved content" 
ON public.saved_content 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own saved content" 
ON public.saved_content 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own saved content" 
ON public.saved_content 
FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own saved content" 
ON public.saved_content 
FOR DELETE 
USING (auth.uid() = user_id);

-- Create updated_at trigger
CREATE TRIGGER update_saved_content_updated_at
BEFORE UPDATE ON public.saved_content
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();