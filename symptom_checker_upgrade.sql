-- Add missing columns to symptoms_history
ALTER TABLE IF EXISTS public.symptoms_history 
ADD COLUMN IF NOT EXISTS suggested_medicines JSONB,
ADD COLUMN IF NOT EXISTS status VARCHAR(50) DEFAULT 'active';

-- Re-verify RLS policies exist
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'symptoms_history' AND policyname = 'Patients can view own symptom history') THEN
        CREATE POLICY "Patients can view own symptom history" ON symptoms_history FOR SELECT USING (auth.uid() = patient_id);
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'symptoms_history' AND policyname = 'Patients can insert own symptom history') THEN
        CREATE POLICY "Patients can insert own symptom history" ON symptoms_history FOR INSERT WITH CHECK (auth.uid() = patient_id);
    END IF;
END $$;
