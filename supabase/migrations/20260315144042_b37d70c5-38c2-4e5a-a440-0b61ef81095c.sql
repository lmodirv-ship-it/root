
-- Create storage bucket for product media
INSERT INTO storage.buckets (id, name, public) VALUES ('product-media', 'product-media', true);

-- Allow authenticated users to upload files
CREATE POLICY "Authenticated users can upload product media"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'product-media');

-- Allow anyone to view product media
CREATE POLICY "Anyone can view product media"
ON storage.objects FOR SELECT TO public
USING (bucket_id = 'product-media');

-- Allow staff/admin to delete product media
CREATE POLICY "Staff and admins can delete product media"
ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'product-media' AND (has_role(auth.uid(), 'staff') OR has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'super_admin')));
