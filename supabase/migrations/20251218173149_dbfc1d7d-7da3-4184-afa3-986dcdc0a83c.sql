-- Create billing_events table to track subscription changes and billing history
CREATE TABLE public.billing_events (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  event_type TEXT NOT NULL, -- 'subscription_started', 'subscription_cancelled', 'subscription_reactivated', 'trial_started', 'payment_success', 'payment_failed'
  description TEXT NOT NULL,
  amount DECIMAL(10, 2) DEFAULT 0,
  currency TEXT DEFAULT 'USD',
  tier TEXT, -- 'free', 'pro', 'agency'
  status TEXT DEFAULT 'completed', -- 'completed', 'pending', 'failed'
  invoice_id TEXT,
  payment_method TEXT,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.billing_events ENABLE ROW LEVEL SECURITY;

-- Create policies for user access
CREATE POLICY "Users can view their own billing events" 
ON public.billing_events 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own billing events" 
ON public.billing_events 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

-- Create index for faster lookups
CREATE INDEX idx_billing_events_user_id ON public.billing_events(user_id);
CREATE INDEX idx_billing_events_created_at ON public.billing_events(created_at DESC);