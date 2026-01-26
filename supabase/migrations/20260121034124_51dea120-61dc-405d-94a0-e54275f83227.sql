-- Add is_favorite column to user_prompt_preferences
ALTER TABLE public.user_prompt_preferences 
ADD COLUMN is_favorite boolean DEFAULT false;

-- Create index for faster favorite queries
CREATE INDEX idx_user_prompt_preferences_favorites 
ON public.user_prompt_preferences(user_id, is_favorite) 
WHERE is_favorite = true;