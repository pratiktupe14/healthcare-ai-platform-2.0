-- 1. Upgrade the appointments table
ALTER TABLE appointments 
ADD COLUMN IF NOT EXISTS consultation_type VARCHAR(50) DEFAULT 'video',
ADD COLUMN IF NOT EXISTS symptoms TEXT,
ADD COLUMN IF NOT EXISTS notes TEXT,
ADD COLUMN IF NOT EXISTS file_url TEXT;

-- 2. Create doctor_profiles table
CREATE TABLE IF NOT EXISTS doctor_profiles (
    id UUID PRIMARY KEY REFERENCES public.users(id) ON DELETE CASCADE,
    specialization VARCHAR(255),
    qualification VARCHAR(255),
    experience VARCHAR(50),
    fee INTEGER,
    rating DECIMAL(3,1),
    languages VARCHAR(255),
    about TEXT,
    education TEXT,
    reviews INTEGER DEFAULT 0
);

-- 3. Seed advanced data for the 6 fake doctors
INSERT INTO doctor_profiles (id, specialization, qualification, experience, fee, rating, languages, about, education, reviews)
VALUES 
    ('d1000000-0000-0000-0000-000000000001', 'Cardiologist', 'MBBS, MD (Cardiology)', '15 Yrs', 800, 4.9, 'English, Hindi', 'Dr. Rajesh is a highly respected cardiologist with over 15 years of experience treating complex heart conditions.', 'MD Cardiology from AIIMS Delhi, Fellowship in Interventional Cardiology', 142),
    ('d2000000-0000-0000-0000-000000000002', 'Dermatologist', 'MBBS, DDVL', '8 Yrs', 600, 4.7, 'English, Marathi', 'Dr. Sneha specializes in advanced skin treatments, clinical dermatology, and aesthetic procedures.', 'DDVL from KEM Hospital Mumbai', 89),
    ('d3000000-0000-0000-0000-000000000003', 'Neurologist', 'MBBS, DM (Neurology)', '12 Yrs', 1000, 4.8, 'English, Hindi, Gujarati', 'Dr. Amit is an expert in treating migraines, epilepsy, and neurodegenerative disorders.', 'DM Neurology from NIMHANS Bangalore', 215),
    ('d4000000-0000-0000-0000-000000000004', 'Orthopedic', 'MBBS, MS (Orthopedics)', '20 Yrs', 900, 4.9, 'English, Hindi', 'Dr. Priya has 20 years of experience in joint replacements, sports injuries, and complex trauma surgeries.', 'MS Orthopedics from CMC Vellore', 304),
    ('d5000000-0000-0000-0000-000000000005', 'Pediatrician', 'MBBS, MD (Pediatrics)', '10 Yrs', 500, 4.8, 'English, Hindi, Bengali', 'Dr. Vikram is dedicated to providing comprehensive care for infants, children, and adolescents.', 'MD Pediatrics from PGIMER Chandigarh', 176),
    ('d6000000-0000-0000-0000-000000000006', 'General Physician', 'MBBS, MD (Internal Medicine)', '5 Yrs', 400, 4.6, 'English, Hindi', 'Dr. Anjali handles chronic disease management, fevers, and preventive healthcare.', 'MD Internal Medicine from AFMC Pune', 65)
ON CONFLICT (id) DO UPDATE 
SET specialization = EXCLUDED.specialization,
    qualification = EXCLUDED.qualification,
    experience = EXCLUDED.experience,
    fee = EXCLUDED.fee,
    rating = EXCLUDED.rating,
    languages = EXCLUDED.languages,
    about = EXCLUDED.about,
    education = EXCLUDED.education,
    reviews = EXCLUDED.reviews;
