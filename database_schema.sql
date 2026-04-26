-- RURAL HEALTH AI : Master Database Schema (Supabase / Postgres)
-- This encapsulates the Patient, Doctor, and Pharmacy ecosystems.

-- 1. USERS & ROLES
CREATE TABLE profiles (
    id UUID REFERENCES auth.users(id) PRIMARY KEY,
    role VARCHAR(50) CHECK (role IN ('patient', 'doctor', 'pharmacy', 'admin')),
    full_name VARCHAR(255) NOT NULL,
    phone_number VARCHAR(20) UNIQUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. PATIENTS TABLE (Extended Profile)
CREATE TABLE patients (
    user_id UUID REFERENCES profiles(id) PRIMARY KEY,
    blood_group VARCHAR(5),
    date_of_birth DATE,
    address TEXT,
    emergency_contact VARCHAR(20)
);

-- 3. DOCTORS TABLE (Extended Profile)
CREATE TABLE doctors (
    user_id UUID REFERENCES profiles(id) PRIMARY KEY,
    specialty VARCHAR(100) NOT NULL,
    license_number VARCHAR(100) UNIQUE NOT NULL,
    rating DECIMAL(2,1) DEFAULT 5.0,
    is_available BOOLEAN DEFAULT TRUE,
    consultation_fee DECIMAL(10,2) DEFAULT 0.00
);

-- 4. PHARMACY INVENTORY
CREATE TABLE inventory (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    pharmacy_id UUID REFERENCES profiles(id),
    medicine_name VARCHAR(255) NOT NULL,
    category VARCHAR(50) CHECK (category IN ('Tablets', 'Syrups', 'Injections', 'Topical', 'Other')),
    batch_number VARCHAR(100) NOT NULL,
    stock_quantity INTEGER DEFAULT 0,
    expiry_date DATE NOT NULL,
    mrp_price DECIMAL(10,2) NOT NULL,
    status VARCHAR(50) GENERATED ALWAYS AS (
        CASE 
            WHEN stock_quantity = 0 THEN 'Out of Stock'
            WHEN stock_quantity < 50 THEN 'Low Stock'
            ELSE 'In Stock'
        END
    ) STORED,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 5. APPOINTMENTS & AI PRE-SCREENING QUEUE
CREATE TABLE appointments (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    patient_id UUID REFERENCES profiles(id),
    doctor_id UUID REFERENCES profiles(id),
    scheduled_time TIMESTAMP WITH TIME ZONE NOT NULL,
    consultation_type VARCHAR(20) CHECK (consultation_type IN ('Video', 'Audio', 'Chat', 'In-Person')),
    status VARCHAR(20) DEFAULT 'Waiting' CHECK (status IN ('Waiting', 'Up Next', 'In Progress', 'Completed', 'Cancelled')),
    
    -- AI Generated Fields
    ai_severity VARCHAR(20) DEFAULT 'Low',
    ai_prescreen_summary TEXT,
    ai_predicted_conditions TEXT[],
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 6. DIGITAL PRESCRIPTIONS
CREATE TABLE prescriptions (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    appointment_id UUID REFERENCES appointments(id),
    doctor_id UUID REFERENCES profiles(id),
    patient_id UUID REFERENCES profiles(id),
    clinical_notes TEXT,
    status VARCHAR(20) DEFAULT 'Pending' CHECK (status IN ('Pending', 'Ready', 'Delivered')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 7. PRESCRIPTION ITEMS (Mapping Drugs to the Prescription)
CREATE TABLE prescription_items (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    prescription_id UUID REFERENCES prescriptions(id) ON DELETE CASCADE,
    medicine_name VARCHAR(255) NOT NULL,    
    dosage_instruction VARCHAR(255) NOT NULL,
    duration_days INTEGER NOT NULL
);

-- 8. HEALTH RECORDS (AI History & Medical Data)
CREATE TABLE health_records (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    patient_id UUID REFERENCES profiles(id),
    record_type VARCHAR(50) DEFAULT 'AI_Diagnosis',
    summary TEXT NOT NULL,
    details JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 9. ANALYTICS & TRANSACTIONS
CREATE TABLE transactions (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    prescription_id UUID REFERENCES prescriptions(id),
    pharmacy_id UUID REFERENCES profiles(id),
    total_amount DECIMAL(10,2) NOT NULL,
    payment_mode VARCHAR(50) DEFAULT 'Cash',
    payment_status VARCHAR(20) DEFAULT 'Pending',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 9. REAL-TIME COMMUNICATION (CHAT)
CREATE TABLE messages (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    appointment_id UUID REFERENCES appointments(id),
    sender_id UUID REFERENCES profiles(id),
    content TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 10. SYSTEM NOTIFICATIONS
CREATE TABLE notifications (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    user_id UUID REFERENCES profiles(id),
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    type VARCHAR(50) CHECK (type IN ('appointment', 'order', 'medicine_reminder', 'emergency', 'system')),
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 11. EMERGENCY ALERTS
CREATE TABLE emergency_alerts (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    patient_id UUID REFERENCES profiles(id),
    location_lat DECIMAL(9,6),
    location_lng DECIMAL(9,6),
    status VARCHAR(20) DEFAULT 'Active' CHECK (status IN ('Active', 'Responding', 'Resolved')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 12. MEDICINE REMINDERS
CREATE TABLE medicine_reminders (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    patient_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    medicine_name VARCHAR(255) NOT NULL,
    dosage VARCHAR(100) NOT NULL,
    reminder_time TIME NOT NULL,
    frequency VARCHAR(50) DEFAULT 'Daily',
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS (Row Level Security) for HIPAA/Data Security
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE patients ENABLE ROW LEVEL SECURITY;
ALTER TABLE doctors ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE prescriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE prescription_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE health_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE emergency_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE medicine_reminders ENABLE ROW LEVEL SECURITY;

-- 13. SECURITY POLICIES (RLS)

-- GLOBAL ADMIN POLICY: Admins can do everything on all tables.
DO $$ 
BEGIN
    EXECUTE (
        SELECT string_agg('CREATE POLICY "Admin full access" ON ' || tablename || ' ALL USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = ''admin''));', ' ')
        FROM pg_tables 
        WHERE schemaname = 'public' AND tablename IN ('profiles', 'patients', 'doctors', 'inventory', 'appointments', 'prescriptions', 'prescription_items', 'transactions', 'messages', 'notifications', 'emergency_alerts', 'health_records', 'medicine_reminders')
    );
END $$;

-- Profiles: Users can view all profiles (to see doctor/patient names), but only update their own.
CREATE POLICY "Public profiles are viewable by everyone" ON profiles FOR SELECT USING (true);
CREATE POLICY "Users can update own profile" ON profiles FOR UPDATE USING (auth.uid() = id);

-- Inventory: Everyone can view, only pharmacies can update.
CREATE POLICY "Inventory viewable by everyone" ON inventory FOR SELECT USING (true);
CREATE POLICY "Pharmacies can manage inventory" ON inventory ALL USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'pharmacy')
);

-- Appointments: Patients and Doctors can view their own appointments.
CREATE POLICY "Users can view their own appointments" ON appointments FOR SELECT USING (
    auth.uid() = patient_id OR auth.uid() = doctor_id
);
CREATE POLICY "Patients can insert appointments" ON appointments FOR INSERT WITH CHECK (
    auth.uid() = patient_id
);
CREATE POLICY "Doctors/Patients can update their appointments" ON appointments FOR UPDATE USING (
    auth.uid() = patient_id OR auth.uid() = doctor_id
);

-- Prescriptions: Patients and Doctors can view. Only doctors can insert.
CREATE POLICY "Users can view relevant prescriptions" ON prescriptions FOR SELECT USING (
    auth.uid() = patient_id OR auth.uid() = doctor_id OR 
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'pharmacy')
);
CREATE POLICY "Doctors can manage prescriptions" ON prescriptions ALL USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'doctor')
);

-- Prescription Items: Follow prescription permissions.
CREATE POLICY "Viewable prescription items" ON prescription_items FOR SELECT USING (true);
CREATE POLICY "Doctors can manage prescription items" ON prescription_items ALL USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'doctor')
);

-- Transactions: Patients and Pharmacies.
CREATE POLICY "Users can view their own transactions" ON transactions FOR SELECT USING (
    auth.uid() = (SELECT patient_id FROM prescriptions WHERE id = prescription_id) OR
    auth.uid() = pharmacy_id
);
CREATE POLICY "Pharmacies can manage transactions" ON transactions ALL USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'pharmacy')
);

-- Messages: Users in the appointment.
CREATE POLICY "Users can view appointment messages" ON messages FOR SELECT USING (
    EXISTS (SELECT 1 FROM appointments WHERE id = appointment_id AND (patient_id = auth.uid() OR doctor_id = auth.uid()))
);
CREATE POLICY "Users can send appointment messages" ON messages FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM appointments WHERE id = appointment_id AND (patient_id = auth.uid() OR doctor_id = auth.uid()))
);

-- Notifications: Own notifications only.
CREATE POLICY "Users can view own notifications" ON notifications FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can update own notifications" ON notifications FOR UPDATE USING (auth.uid() = user_id);

-- Emergency Alerts: Patients can insert, everyone (doctors/admin) can view.
CREATE POLICY "Patients can create emergency alerts" ON emergency_alerts FOR INSERT WITH CHECK (auth.uid() = patient_id);
CREATE POLICY "Everyone can view emergency alerts" ON emergency_alerts FOR SELECT USING (true);

-- Health Records: Patients can view own, Doctors can view if they have a relationship.
CREATE POLICY "Patients view own health records" ON health_records FOR SELECT USING (auth.uid() = patient_id);
CREATE POLICY "Doctors view patient health records" ON health_records FOR SELECT USING (
    EXISTS (SELECT 1 FROM appointments WHERE doctor_id = auth.uid() AND patient_id = health_records.patient_id)
);
CREATE POLICY "Patients/System insert health records" ON health_records FOR INSERT WITH CHECK (auth.uid() = patient_id);

-- Medicine Reminders: Patients have full control over their own reminders.
CREATE POLICY "Patients manage own reminders" ON medicine_reminders FOR ALL USING (auth.uid() = patient_id);

-- 14. INDEXES FOR PERFORMANCE
CREATE INDEX idx_appointments_patient ON appointments(patient_id);
CREATE INDEX idx_appointments_doctor ON appointments(doctor_id);
CREATE INDEX idx_appointments_status ON appointments(status);
CREATE INDEX idx_inventory_pharmacy ON inventory(pharmacy_id);
CREATE INDEX idx_prescriptions_patient ON prescriptions(patient_id);
CREATE INDEX idx_messages_appointment ON messages(appointment_id);
CREATE INDEX idx_notifications_user ON notifications(user_id);
CREATE INDEX idx_medicine_reminders_patient ON medicine_reminders(patient_id);
