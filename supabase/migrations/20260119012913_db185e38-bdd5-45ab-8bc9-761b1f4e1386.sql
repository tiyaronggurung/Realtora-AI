-- Create table to track sent trial expiry reminders
CREATE TABLE public.trial_reminder_logs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  reminder_type TEXT NOT NULL, -- '3_day' or '1_day'
  sent_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  email TEXT NOT NULL,
  UNIQUE(user_id, reminder_type)
);

-- Enable RLS
ALTER TABLE public.trial_reminder_logs ENABLE ROW LEVEL SECURITY;

-- Only allow backend (service role) to insert/read
CREATE POLICY "Service role can manage trial reminders"
ON public.trial_reminder_logs
FOR ALL
USING (false)
WITH CHECK (false);

-- Add index for efficient lookups
CREATE INDEX idx_trial_reminder_logs_user_type ON public.trial_reminder_logs(user_id, reminder_type);