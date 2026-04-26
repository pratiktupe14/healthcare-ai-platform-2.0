-- 1. Create doctor_availability table
CREATE TABLE IF NOT EXISTS public.doctor_availability (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    doctor_id UUID REFERENCES users(id) ON DELETE CASCADE,
    day_of_week VARCHAR(20), -- 'Monday', 'Tuesday', etc.
    start_time TIME,
    end_time TIME,
    is_available BOOLEAN DEFAULT true,
    UNIQUE(doctor_id, day_of_week)
);

-- 2. Enable RLS
ALTER TABLE public.doctor_availability ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Doctors can manage own availability" ON public.doctor_availability ALL USING (auth.uid() = doctor_id);
CREATE POLICY "Public can view availability" ON public.doctor_availability FOR SELECT USING (true);

-- 3. Enable Realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.doctor_availability;
