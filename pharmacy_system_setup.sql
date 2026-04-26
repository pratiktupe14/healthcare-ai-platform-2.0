-- =========================================================
-- PHARMACY INVENTORY & MEDICINE ORDERS MIGRATION
-- =========================================================

-- 1. Pharmacy Inventory Table
CREATE TABLE IF NOT EXISTS public.pharmacy_inventory (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    pharmacy_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
    medicine_name VARCHAR(255) NOT NULL,
    medicine_type VARCHAR(100) NOT NULL, -- Tablet, Syrup, Injection, etc.
    stock INTEGER NOT NULL DEFAULT 0,
    price DECIMAL(10, 2) NOT NULL,
    expiry_date DATE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Medicine Orders Table
CREATE TABLE IF NOT EXISTS public.medicine_orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
    pharmacy_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
    medicine_id UUID REFERENCES public.pharmacy_inventory(id) ON DELETE CASCADE,
    quantity INTEGER NOT NULL DEFAULT 1,
    delivery_type VARCHAR(50) NOT NULL, -- Home Delivery, Self Pickup
    status VARCHAR(50) DEFAULT 'Pending', -- Pending, Processing, Ready, Completed, Cancelled
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. Notifications Table
CREATE TABLE IF NOT EXISTS public.notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    is_read BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. Enable RLS and setup policies
ALTER TABLE public.pharmacy_inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.medicine_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- Allow anyone to read inventory
CREATE POLICY "Public Read Inventory" 
ON public.pharmacy_inventory FOR SELECT USING (true);

-- Allow pharmacists to manage their own inventory
CREATE POLICY "Pharmacists manage own inventory" 
ON public.pharmacy_inventory FOR ALL USING (auth.uid() = pharmacy_id);

-- Patients can view and insert their own orders
CREATE POLICY "Patients manage own orders" 
ON public.medicine_orders FOR ALL USING (auth.uid() = patient_id);

-- Pharmacists can view and update orders assigned to them
CREATE POLICY "Pharmacists manage assigned orders" 
ON public.medicine_orders FOR ALL USING (auth.uid() = pharmacy_id);

-- Users can read and update their own notifications
CREATE POLICY "Users read own notifications" 
ON public.notifications FOR ALL USING (auth.uid() = user_id);

-- Allow inserting notifications globally (for triggers/backend)
CREATE POLICY "Insert notifications globally" 
ON public.notifications FOR INSERT WITH CHECK (true);

-- =========================================================
-- SEED DUMMY DATA
-- =========================================================

-- Create a dummy pharmacy user if not exists (using UUID generation for safe insertion)
-- Assuming we have an existing pharmacy user, we'll try to link to them or just use NULL if allowed.
-- Wait, pharmacy_id in inventory is references public.users(id). We will insert some generic items, 
-- but we need a valid user ID. To make seeding safe, we will just insert them without a specific pharmacy_id 
-- or we can drop the NOT NULL if it has one (it doesn't have NOT NULL).

INSERT INTO public.pharmacy_inventory (medicine_name, medicine_type, stock, price, expiry_date)
VALUES
    ('Paracetamol 500mg', 'Tablet', 500, 15.00, '2027-12-31'),
    ('Amoxicillin 250mg', 'Capsule', 150, 45.50, '2026-10-15'),
    ('Cetirizine 10mg', 'Tablet', 300, 22.00, '2028-05-20'),
    ('Ibuprofen 400mg', 'Tablet', 400, 28.75, '2027-08-11'),
    ('Cough Syrup (Guaifenesin)', 'Syrup', 85, 85.00, '2025-11-30'),
    ('Omeprazole 20mg', 'Capsule', 200, 55.00, '2026-06-30')
ON CONFLICT DO NOTHING;
