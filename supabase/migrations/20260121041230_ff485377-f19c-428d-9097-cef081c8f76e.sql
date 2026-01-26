-- Add UPDATE policy for power_up_favorites so users can update sort_order
CREATE POLICY "Users can update their own power-up favorites"
ON public.power_up_favorites
FOR UPDATE
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);