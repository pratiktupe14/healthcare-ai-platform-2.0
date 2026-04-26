

-- 1. USERS
CREATE TABLE users (
    id UUID REFERENCES auth.users(id) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    role VARCHAR(50) CHECK (role IN ('patient', 'doctor', 'pharmacy', 'admin')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. APPOINTMENTS
CREATE TABLE appointments (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    patient_id UUID REFERENCES users(id) ON DELETE CASCADE,
    doctor_id UUID REFERENCES users(id) ON DELETE CASCADE,
    appointment_date TIMESTAMP WITH TIME ZONE NOT NULL,
    status VARCHAR(50) DEFAULT 'Pending' CHECK (status IN ('Pending', 'Confirmed', 'In Progress', 'Completed', 'Cancelled'))
);

-- 3. PRESCRIPTIONS
CREATE TABLE prescriptions (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    doctor_id UUID REFERENCES users(id) ON DELETE CASCADE,
    patient_id UUID REFERENCES users(id) ON DELETE CASCADE,
    medicines JSONB NOT NULL, -- Storing list of medicines as JSON array
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. ORDERS (Pharmacy Ecosystem)
CREATE TABLE orders (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    patient_id UUID REFERENCES users(id) ON DELETE CASCADE,
    pharmacy_id UUID REFERENCES users(id) ON DELETE CASCADE,
    prescription_id UUID REFERENCES prescriptions(id) ON DELETE SET NULL,
    delivery_type VARCHAR(50) CHECK (delivery_type IN ('Pickup', 'Delivery')),
    status VARCHAR(50) DEFAULT 'Pending' CHECK (status IN ('Pending', 'Processing', 'Ready', 'Completed', 'Cancelled'))
);

-- 5. PHARMACY INVENTORY
CREATE TABLE pharmacy_inventory (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    medicine_name VARCHAR(255) NOT NULL,
    stock INTEGER DEFAULT 0,
    price DECIMAL(10,2) NOT NULL,
    expiry_date DATE NOT NULL
);

-- 6. HEALTH RECORDS
CREATE TABLE health_records (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    patient_id UUID REFERENCES users(id) ON DELETE CASCADE,
    file_url TEXT,
    record_type VARCHAR(100) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 7. MEDICINE REMINDERS
CREATE TABLE medicine_reminders (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    patient_id UUID REFERENCES users(id) ON DELETE CASCADE,
    medicine_name VARCHAR(255) NOT NULL,
    reminder_time TIME NOT NULL,
    status VARCHAR(50) DEFAULT 'Active' CHECK (status IN ('Active', 'Completed', 'Paused'))
);

-- 8. NOTIFICATIONS
CREATE TABLE notifications (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    message TEXT NOT NULL,
    type VARCHAR(50) NOT NULL,
    read_status BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-----------------------------------------------------------
-- ENABLE ROW LEVEL SECURITY (RLS)
-----------------------------------------------------------
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE prescriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE pharmacy_inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE health_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE medicine_reminders ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-----------------------------------------------------------
-- SECURITY POLICIES
-----------------------------------------------------------

-- GLOBAL ADMIN POLICY: Admins have full access to everything
DO $$ 
BEGIN
    EXECUTE (
        SELECT string_agg('CREATE POLICY "Admin full access" ON ' || tablename || ' ALL USING (EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = ''admin''));', ' ')
        FROM pg_tables 
        WHERE schemaname = 'public' AND tablename IN ('users', 'appointments', 'prescriptions', 'orders', 'pharmacy_inventory', 'health_records', 'medicine_reminders', 'notifications')
    );
END $$;

-- USERS: Everyone can read basic users, users can only update themselves.
CREATE POLICY "Public users viewable" ON users FOR SELECT USING (true);
CREATE POLICY "Users can update themselves" ON users FOR UPDATE USING (auth.uid() = id);

-- APPOINTMENTS: Patients/Doctors view/update own. Patients insert.
CREATE POLICY "View own appointments" ON appointments FOR SELECT USING (auth.uid() = patient_id OR auth.uid() = doctor_id);
CREATE POLICY "Insert own appointments" ON appointments FOR INSERT WITH CHECK (auth.uid() = patient_id);
CREATE POLICY "Update own appointments" ON appointments FOR UPDATE USING (auth.uid() = patient_id OR auth.uid() = doctor_id);

-- PRESCRIPTIONS: Patients/Doctors view own. Doctors insert/update.
CREATE POLICY "View own prescriptions" ON prescriptions FOR SELECT USING (auth.uid() = patient_id OR auth.uid() = doctor_id);
CREATE POLICY "Doctors manage prescriptions" ON prescriptions ALL USING (EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'doctor'));

-- ORDERS: Patients view own. Pharmacy view all/update status. Patients insert.
CREATE POLICY "Patients view own orders" ON orders FOR SELECT USING (auth.uid() = patient_id);
CREATE POLICY "Pharmacies manage orders" ON orders ALL USING (EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'pharmacy'));
CREATE POLICY "Patients insert orders" ON orders FOR INSERT WITH CHECK (auth.uid() = patient_id);

-- PHARMACY INVENTORY: Everyone views. Pharmacy manages.
CREATE POLICY "Public inventory" ON pharmacy_inventory FOR SELECT USING (true);
CREATE POLICY "Pharmacies manage inventory" ON pharmacy_inventory ALL USING (EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'pharmacy'));

-- HEALTH RECORDS: Patients manage own. Doctors view assigned patients.
CREATE POLICY "Patients manage own records" ON health_records ALL USING (auth.uid() = patient_id);
CREATE POLICY "Doctors view patient records" ON health_records FOR SELECT USING (
    EXISTS (SELECT 1 FROM appointments WHERE doctor_id = auth.uid() AND patient_id = health_records.patient_id)
);

-- MEDICINE REMINDERS: Patients manage own.
CREATE POLICY "Patients manage own reminders" ON medicine_reminders ALL USING (auth.uid() = patient_id);

-- NOTIFICATIONS: Users manage own.
CREATE POLICY "Users manage own notifications" ON notifications ALL USING (auth.uid() = user_id);

-----------------------------------------------------------
-- INDEXES FOR OPTIMIZATION
-----------------------------------------------------------
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_appointments_patient ON appointments(patient_id);
CREATE INDEX idx_appointments_doctor ON appointments(doctor_id);
CREATE INDEX idx_orders_patient ON orders(patient_id);
CREATE INDEX idx_orders_pharmacy ON orders(pharmacy_id);
CREATE INDEX idx_prescriptions_patient ON prescriptions(patient_id);
CREATE INDEX idx_medicine_reminders_patient ON medicine_reminders(patient_id);
CREATE INDEX idx_notifications_user ON notifications(user_id);
