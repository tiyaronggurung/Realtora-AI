-- Enable realtime for profiles table so avatar updates propagate instantly
ALTER PUBLICATION supabase_realtime ADD TABLE public.profiles;