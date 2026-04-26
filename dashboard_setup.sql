-- 1. Create the `medicine_reminders` table
CREATE TABLE IF NOT EXISTS medicine_reminders (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    patient_id UUID REFERENCES users(id) ON DELETE CASCADE,
    medicine_name VARCHAR(255) NOT NULL,
    reminder_time TIME NOT NULL,
    status VARCHAR(50) DEFAULT 'Pending' CHECK (status IN ('Pending', 'Taken', 'Skipped')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Enable Row Level Security (RLS)
ALTER TABLE medicine_reminders ENABLE ROW LEVEL SECURITY;

-- 3. Create RLS Policies
-- Allow patients to select their own reminders
CREATE POLICY "Patients can view own reminders" 
ON medicine_reminders FOR SELECT 
USING (auth.uid() = patient_id);

-- Allow patients to insert their own reminders
CREATE POLICY "Patients can insert own reminders" 
ON medicine_reminders FOR INSERT 
WITH CHECK (auth.uid() = patient_id);

-- Allow patients to update their own reminders
CREATE POLICY "Patients can update own reminders" 
ON medicine_reminders FOR UPDATE 
USING (auth.uid() = patient_id);

-- Allow patients to delete their own reminders
CREATE POLICY "Patients can delete own reminders" 
ON medicine_reminders FOR DELETE 
USING (auth.uid() = patient_id);
