-- 1. Create a public bucket for health records
INSERT INTO storage.buckets (id, name, public) 
VALUES ('health_records', 'health_records', true)
ON CONFLICT (id) DO NOTHING;

-- 2. Allow patients to upload their own files
CREATE POLICY "Patients can upload own health records" 
ON storage.objects FOR INSERT 
WITH CHECK (
  bucket_id = 'health_records' AND auth.uid()::text = (storage.foldername(name))[1]
);

-- 3. Allow patients to view their own files
CREATE POLICY "Patients can view own health records" 
ON storage.objects FOR SELECT 
USING (
  bucket_id = 'health_records' AND auth.uid()::text = (storage.foldername(name))[1]
);

-- 4. Allow patients to delete their own files
CREATE POLICY "Patients can delete own health records" 
ON storage.objects FOR DELETE 
USING (
  bucket_id = 'health_records' AND auth.uid()::text = (storage.foldername(name))[1]
);

-- Note: We assume uploads will be placed in a folder matching the user's UUID
-- e.g., health_records/<patient_id>/filename.pdf
