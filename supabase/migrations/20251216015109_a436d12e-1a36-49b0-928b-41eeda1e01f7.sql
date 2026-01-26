-- Add unique constraint for user_id + platform combination to enable upsert
ALTER TABLE public.social_connections 
ADD CONSTRAINT social_connections_user_platform_unique 
UNIQUE (user_id, platform);