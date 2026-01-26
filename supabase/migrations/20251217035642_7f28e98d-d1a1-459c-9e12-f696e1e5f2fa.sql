-- Create table to track active user sessions (single device enforcement)
CREATE TABLE public.active_sessions (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  session_id TEXT NOT NULL,
  device_info TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.active_sessions ENABLE ROW LEVEL SECURITY;

-- Users can only view their own session
CREATE POLICY "Users can view own session"
ON public.active_sessions
FOR SELECT
USING (auth.uid() = user_id);

-- Users can insert their own session
CREATE POLICY "Users can insert own session"
ON public.active_sessions
FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Users can update their own session
CREATE POLICY "Users can update own session"
ON public.active_sessions
FOR UPDATE
USING (auth.uid() = user_id);

-- Users can delete their own session
CREATE POLICY "Users can delete own session"
ON public.active_sessions
FOR DELETE
USING (auth.uid() = user_id);

-- Trigger to update updated_at
CREATE TRIGGER update_active_sessions_updated_at
BEFORE UPDATE ON public.active_sessions
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();