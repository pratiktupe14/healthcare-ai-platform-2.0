-- =========================================================
-- MEDICINE REMINDERS SYSTEM MIGRATION
-- =========================================================

-- 1. Create Medicine Reminders Table
CREATE TABLE IF NOT EXISTS public.medicine_reminders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
    medicine_name VARCHAR(255) NOT NULL,
    dosage VARCHAR(100) NOT NULL,
    reminder_date DATE NOT NULL,
    reminder_time TIME NOT NULL,
    repeat_type VARCHAR(50) DEFAULT 'Once', -- Once, Daily
    note TEXT,
    status VARCHAR(50) DEFAULT 'Pending', -- Pending, Taken, Missed
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Enable RLS
ALTER TABLE public.medicine_reminders ENABLE ROW LEVEL SECURITY;

-- 3. RLS Policies
-- Patients can manage their own reminders
CREATE POLICY "Patients manage own reminders" 
ON public.medicine_reminders FOR ALL USING (auth.uid() = patient_id);
