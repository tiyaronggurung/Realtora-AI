-- Add scheduled downgrade columns to track tier changes at period end
ALTER TABLE public.user_subscriptions 
ADD COLUMN IF NOT EXISTS scheduled_tier text DEFAULT NULL,
ADD COLUMN IF NOT EXISTS scheduled_change_at timestamp with time zone DEFAULT NULL;

-- Add comment for clarity
COMMENT ON COLUMN public.user_subscriptions.scheduled_tier IS 'The tier user will be moved to when current_period_ends_at is reached';
COMMENT ON COLUMN public.user_subscriptions.scheduled_change_at IS 'When the scheduled tier change should take effect';