-- =========================================================
-- HEALTH RECORDS & STORAGE BUCKET MIGRATION
-- =========================================================

-- 1. Create the `health_records` table
CREATE TABLE IF NOT EXISTS public.health_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
    file_name TEXT NOT NULL,
    file_url TEXT NOT NULL,
    record_type VARCHAR(100) NOT NULL, -- e.g., 'Lab Report', 'Prescription', 'Scan'
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Enable Row Level Security (RLS)
ALTER TABLE public.health_records ENABLE ROW LEVEL SECURITY;

-- 3. Create RLS Policies for the table
-- Patients can view their own records
CREATE POLICY "Patients can view own records" 
ON public.health_records 
FOR SELECT 
USING (auth.uid() = patient_id);

-- Patients can insert their own records
CREATE POLICY "Patients can insert own records" 
ON public.health_records 
FOR INSERT 
WITH CHECK (auth.uid() = patient_id);

-- Patients can delete their own records
CREATE POLICY "Patients can delete own records" 
ON public.health_records 
FOR DELETE 
USING (auth.uid() = patient_id);

-- =========================================================
-- STORAGE BUCKET CONFIGURATION
-- =========================================================

-- Insert the bucket if it doesn't exist
INSERT INTO storage.buckets (id, name, public)
VALUES ('patient_records', 'patient_records', true)
ON CONFLICT (id) DO NOTHING;

-- Storage RLS Policies
-- Allow anyone to read files (since the bucket is public and links are UUID hashed)
CREATE POLICY "Public Read Access" 
ON storage.objects 
FOR SELECT 
USING (bucket_id = 'patient_records');

-- Allow authenticated users to upload files
CREATE POLICY "Authenticated users can upload records" 
ON storage.objects 
FOR INSERT 
WITH CHECK (
    bucket_id = 'patient_records' AND 
    auth.role() = 'authenticated'
);

-- Allow users to delete their own files
CREATE POLICY "Users can delete own records" 
ON storage.objects 
FOR DELETE 
USING (
    bucket_id = 'patient_records' AND 
    auth.uid() = owner
);
