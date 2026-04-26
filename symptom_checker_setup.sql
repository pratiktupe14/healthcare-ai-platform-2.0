-- 1. Create the `symptoms_history` table
CREATE TABLE IF NOT EXISTS symptoms_history (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    patient_id UUID REFERENCES users(id) ON DELETE CASCADE,
    symptoms TEXT NOT NULL,
    predicted_disease VARCHAR(255),
    severity VARCHAR(50) CHECK (severity IN ('Low', 'Medium', 'High')),
    recommendation TEXT,
    specialist VARCHAR(255),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Enable Row Level Security (RLS)
ALTER TABLE symptoms_history ENABLE ROW LEVEL SECURITY;

-- 3. Create RLS Policies
-- Allow patients to view their own history
CREATE POLICY "Patients can view own symptom history" 
ON symptoms_history FOR SELECT 
USING (auth.uid() = patient_id);

-- Allow patients to insert their own history
CREATE POLICY "Patients can insert own symptom history" 
ON symptoms_history FOR INSERT 
WITH CHECK (auth.uid() = patient_id);

-- Allow patients to delete their own history
CREATE POLICY "Patients can delete own symptom history" 
ON symptoms_history FOR DELETE 
USING (auth.uid() = patient_id);
