-- 1. Telemedicine Sessions
CREATE TABLE IF NOT EXISTS telemedicine_sessions (
    session_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    appointment_id UUID REFERENCES appointments(id) ON DELETE CASCADE,
    doctor_id UUID REFERENCES public.users(id),
    patient_id UUID REFERENCES public.users(id),
    start_time TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    end_time TIMESTAMP WITH TIME ZONE,
    notes TEXT,
    status VARCHAR(50) DEFAULT 'ongoing' -- ongoing, completed
);

-- 2. Medical Reports
CREATE TABLE IF NOT EXISTS medical_reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
    report_file TEXT NOT NULL,
    raw_text TEXT,
    ai_summary JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. Prescriptions
CREATE TABLE IF NOT EXISTS prescriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID REFERENCES telemedicine_sessions(session_id) ON DELETE CASCADE,
    doctor_id UUID REFERENCES public.users(id),
    patient_id UUID REFERENCES public.users(id),
    medicines JSONB NOT NULL, -- Array of {name, dosage, duration}
    notes TEXT,
    status VARCHAR(50) DEFAULT 'Sent to Pharmacy',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. Pharmacy Orders
CREATE TABLE IF NOT EXISTS pharmacy_orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    prescription_id UUID REFERENCES prescriptions(id) ON DELETE CASCADE,
    patient_id UUID REFERENCES public.users(id),
    order_status VARCHAR(50) DEFAULT 'Pending', -- Pending, Packed, Delivered
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
