-- 1. Add INSERT policy for users table
-- This allows newly signed up users to create their own profile record.
DROP POLICY IF EXISTS "Users can insert themselves" ON public.users;
CREATE POLICY "Users can insert themselves" ON public.users FOR INSERT WITH CHECK (auth.uid() = id);

-- 2. Verify and expand update policy
DROP POLICY IF EXISTS "Users can update themselves" ON public.users;
CREATE POLICY "Users can update themselves" ON public.users FOR UPDATE USING (auth.uid() = id);

-- 3. Verify select policy
DROP POLICY IF EXISTS "Public users viewable" ON public.users;
CREATE POLICY "Public users viewable" ON public.users FOR SELECT USING (true);
