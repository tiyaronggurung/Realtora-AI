-- Drop the existing restrictive policy and recreate with proper access
-- Users should be able to check their own roles (needed for the useAdmin hook)
DROP POLICY IF EXISTS "Users can view their own roles" ON public.user_roles;

CREATE POLICY "Users can view their own roles"
ON public.user_roles
FOR SELECT
USING (auth.uid() = user_id);