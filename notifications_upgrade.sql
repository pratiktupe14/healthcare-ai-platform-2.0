-- 1. Update the notifications table check constraint to be more flexible
ALTER TABLE public.notifications DROP CONSTRAINT IF EXISTS notifications_type_check;
ALTER TABLE public.notifications ADD CONSTRAINT notifications_type_check CHECK (type IN ('alert', 'reminder', 'success', 'message', 'appointment', 'order'));

-- 2. Ensure Realtime is enabled for notifications
ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;

-- 3. Fix any existing RLS issues (Allowing system inserts)
DROP POLICY IF EXISTS "Users can insert own notifications" ON public.notifications;
CREATE POLICY "Anyone can insert notifications" ON public.notifications FOR INSERT WITH CHECK (true);
