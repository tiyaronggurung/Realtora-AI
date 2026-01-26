-- Add is_starter column to media_library to identify seeded content
ALTER TABLE public.media_library 
ADD COLUMN IF NOT EXISTS is_starter BOOLEAN DEFAULT false;

-- Create a function that will be triggered on new user signup to seed media
-- This function uses pg_net to call the edge function asynchronously
CREATE OR REPLACE FUNCTION public.trigger_seed_user_media()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  -- Use pg_net to call the edge function asynchronously
  -- This won't block the signup process
  PERFORM net.http_post(
    url := current_setting('app.settings.supabase_url', true) || '/functions/v1/seed-user-media',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || current_setting('app.settings.service_role_key', true)
    ),
    body := jsonb_build_object('user_id', NEW.id)
  );
  
  RETURN NEW;
EXCEPTION
  WHEN OTHERS THEN
    -- Don't fail signup if media seeding fails
    RAISE WARNING 'Failed to trigger media seeding for user %: %', NEW.id, SQLERRM;
    RETURN NEW;
END;
$$;

-- Create trigger to seed media on new user signup
DROP TRIGGER IF EXISTS on_auth_user_created_seed_media ON auth.users;
CREATE TRIGGER on_auth_user_created_seed_media
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.trigger_seed_user_media();