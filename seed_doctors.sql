-- 1. Ensure appointments table has appointment_time column
ALTER TABLE appointments 
ADD COLUMN IF NOT EXISTS appointment_time VARCHAR(50);

-- 2. Insert 6 Sample Doctors into users table
-- We use unique UUIDs for each doctor so they can be referenced properly.
INSERT INTO users (id, name, email, role)
VALUES 
    ('d1000000-0000-0000-0000-000000000001', 'Dr. Rajesh Sharma', 'dr.rajesh@hospital.com', 'doctor'),
    ('d2000000-0000-0000-0000-000000000002', 'Dr. Sneha Patel', 'dr.sneha@hospital.com', 'doctor'),
    ('d3000000-0000-0000-0000-000000000003', 'Dr. Amit Kumar', 'dr.amit@hospital.com', 'doctor'),
    ('d4000000-0000-0000-0000-000000000004', 'Dr. Priya Desai', 'dr.priya@hospital.com', 'doctor'),
    ('d5000000-0000-0000-0000-000000000005', 'Dr. Vikram Singh', 'dr.vikram@hospital.com', 'doctor'),
    ('d6000000-0000-0000-0000-000000000006', 'Dr. Anjali Gupta', 'dr.anjali@hospital.com', 'doctor')
ON CONFLICT (id) DO NOTHING;

-- If your system uses a 'profiles' table instead of 'users', run this as well to be safe:
CREATE TABLE IF NOT EXISTS profiles (
    id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    full_name VARCHAR(255),
    role VARCHAR(50)
);

INSERT INTO profiles (id, full_name, role)
VALUES 
    ('d1000000-0000-0000-0000-000000000001', 'Dr. Rajesh Sharma', 'doctor'),
    ('d2000000-0000-0000-0000-000000000002', 'Dr. Sneha Patel', 'doctor'),
    ('d3000000-0000-0000-0000-000000000003', 'Dr. Amit Kumar', 'doctor'),
    ('d4000000-0000-0000-0000-000000000004', 'Dr. Priya Desai', 'doctor'),
    ('d5000000-0000-0000-0000-000000000005', 'Dr. Vikram Singh', 'doctor'),
    ('d6000000-0000-0000-0000-000000000006', 'Dr. Anjali Gupta', 'doctor')
ON CONFLICT (id) DO NOTHING;
