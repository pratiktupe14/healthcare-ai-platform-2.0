-- =========================================================
-- REAL-TIME CHAT SYSTEM MIGRATION
-- =========================================================

-- 1. Create Chat Messages Table
CREATE TABLE IF NOT EXISTS public.chat_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sender_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    receiver_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    message_text TEXT,
    file_url TEXT,
    message_type VARCHAR(50) DEFAULT 'text', -- text, file, image
    read_status BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Enable Row Level Security (RLS)
ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;

-- 3. RLS Policies for Messages
-- Users can read messages where they are sender or receiver
CREATE POLICY "Users can read their own chats" 
ON public.chat_messages FOR SELECT 
USING (auth.uid() = sender_id OR auth.uid() = receiver_id);

-- Users can insert messages only if they are the sender
CREATE POLICY "Users can send messages" 
ON public.chat_messages FOR INSERT 
WITH CHECK (auth.uid() = sender_id);

-- Users can update message read_status if they are the receiver
CREATE POLICY "Users can mark messages as read" 
ON public.chat_messages FOR UPDATE 
USING (auth.uid() = receiver_id);

-- =========================================================
-- STORAGE BUCKET CONFIGURATION FOR CHAT FILES
-- =========================================================

-- Insert the bucket if it doesn't exist
INSERT INTO storage.buckets (id, name, public)
VALUES ('chat_files', 'chat_files', true)
ON CONFLICT (id) DO NOTHING;

-- Storage RLS Policies
-- Allow anyone to read files (since the bucket is public and links are UUID hashed)
CREATE POLICY "Public Read Access for Chats" 
ON storage.objects FOR SELECT USING (bucket_id = 'chat_files');

-- Allow authenticated users to upload files
CREATE POLICY "Authenticated users can upload chat files" 
ON storage.objects FOR INSERT 
WITH CHECK (bucket_id = 'chat_files' AND auth.role() = 'authenticated');

-- =========================================================
-- ENABLE REALTIME PUBLICATION
-- =========================================================
-- This ensures Supabase emits Realtime events for chat_messages
ALTER PUBLICATION supabase_realtime ADD TABLE public.chat_messages;
