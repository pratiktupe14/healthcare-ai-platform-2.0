-- 1. Create emergency_alerts table
CREATE TABLE IF NOT EXISTS public.emergency_alerts (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    patient_id UUID REFERENCES users(id) ON DELETE CASCADE,
    latitude DECIMAL(10, 8),
    longitude DECIMAL(11, 8),
    status VARCHAR(50) DEFAULT 'Active',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Enable RLS
ALTER TABLE public.emergency_alerts ENABLE ROW LEVEL SECURITY;

-- 3. Policies
CREATE POLICY "Patients can insert their own alerts" ON public.emergency_alerts FOR INSERT WITH CHECK (auth.uid() = patient_id);
CREATE POLICY "Admins/Doctors can view alerts" ON public.emergency_alerts FOR SELECT USING (true); -- Simplified for now

-- 4. Enable Realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.emergency_alerts;
