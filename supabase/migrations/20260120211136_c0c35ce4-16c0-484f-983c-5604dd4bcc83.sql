-- Create a function to seed default templates for new users
-- This auto-favorites the top 10 templates from content_templates
CREATE OR REPLACE FUNCTION public.seed_user_templates()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  template_record RECORD;
BEGIN
  -- Insert top 10 templates as favorites for the new user
  FOR template_record IN 
    SELECT id FROM public.content_templates 
    WHERE is_active = true 
    ORDER BY sort_order 
    LIMIT 10
  LOOP
    INSERT INTO public.user_template_preferences (user_id, template_id, is_favorite, usage_count)
    VALUES (NEW.id, template_record.id, true, 0)
    ON CONFLICT DO NOTHING;
  END LOOP;
  
  RETURN NEW;
END;
$$;

-- Create trigger to seed templates on new user signup
DROP TRIGGER IF EXISTS on_auth_user_created_seed_templates ON auth.users;
CREATE TRIGGER on_auth_user_created_seed_templates
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.seed_user_templates();