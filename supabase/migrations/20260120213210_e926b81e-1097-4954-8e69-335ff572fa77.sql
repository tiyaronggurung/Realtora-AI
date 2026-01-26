-- Create a storage bucket for shared starter media files
INSERT INTO storage.buckets (id, name, public)
VALUES ('starter-media', 'starter-media', true)
ON CONFLICT (id) DO NOTHING;

-- Allow public read access to starter media
CREATE POLICY "Public read access to starter media"
ON storage.objects FOR SELECT
USING (bucket_id = 'starter-media');

-- Only admins can manage starter media files
CREATE POLICY "Admins can manage starter media"
ON storage.objects FOR ALL
USING (bucket_id = 'starter-media' AND public.has_role(auth.uid(), 'admin'))
WITH CHECK (bucket_id = 'starter-media' AND public.has_role(auth.uid(), 'admin'));