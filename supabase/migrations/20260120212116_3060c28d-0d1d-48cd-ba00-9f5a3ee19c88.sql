-- Add unique constraint for user_id + template_id to enable upsert
ALTER TABLE public.user_template_preferences 
ADD CONSTRAINT user_template_preferences_user_template_unique 
UNIQUE (user_id, template_id);