-- Supabase Schema for Koottu

-- 1. Profiles Table (Extends Supabase Auth)
CREATE TABLE public.profiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  username TEXT UNIQUE,
  mobile_number TEXT UNIQUE,
  avatar_url TEXT,
  bio TEXT
);

-- Turn on RLS
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Allow public read access to profiles
CREATE POLICY "Public profiles are viewable by everyone."
  ON public.profiles FOR SELECT
  USING ( true );

-- Users can insert/update their own profile
CREATE POLICY "Users can insert their own profile."
  ON public.profiles FOR INSERT
  WITH CHECK ( auth.uid() = id );
  
CREATE POLICY "Users can update their own profile."
  ON public.profiles FOR UPDATE
  USING ( auth.uid() = id );


-- 2. Videos Table (Koottu Shorts)
CREATE TABLE public.videos (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  owner_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  video_url TEXT NOT NULL,
  caption TEXT,
  tags TEXT[],
  likes_count INTEGER DEFAULT 0,
  comments_count INTEGER DEFAULT 0,
  views_count INTEGER DEFAULT 0
);

ALTER TABLE public.videos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Videos are viewable by everyone."
  ON public.videos FOR SELECT
  USING ( true );

CREATE POLICY "Users can insert their own videos."
  ON public.videos FOR INSERT
  WITH CHECK ( auth.uid() = owner_id );

CREATE POLICY "Users can update their own videos (e.g. for captions or increments)."
  ON public.videos FOR UPDATE
  USING ( auth.uid() = owner_id );


-- 3. Video Likes Table (To prevent duplicate likes)
CREATE TABLE public.video_likes (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  video_id UUID REFERENCES public.videos(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  UNIQUE(video_id, user_id)
);

ALTER TABLE public.video_likes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Likes are viewable by everyone."
  ON public.video_likes FOR SELECT
  USING ( true );

CREATE POLICY "Users can like a video."
  ON public.video_likes FOR INSERT
  WITH CHECK ( auth.uid() = user_id );

CREATE POLICY "Users can unlike a video."
  ON public.video_likes FOR DELETE
  USING ( auth.uid() = user_id );


-- 4. Chat Messages Table (We don't need a sessions table if we just use ephemeral Realtime channels, but if we want persistence we can use this)
CREATE TABLE public.chat_messages (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  channel_id TEXT NOT NULL,
  sender_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  message TEXT NOT NULL
);

ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read messages in their channels."
  ON public.chat_messages FOR SELECT
  USING ( true ); -- You could restrict this by channel_id, but for an anonymous public app this might be fine.

CREATE POLICY "Users can insert messages."
  ON public.chat_messages FOR INSERT
  WITH CHECK ( auth.uid() = sender_id );


-- Automatically create a profile when a new user signs up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, username, mobile_number, avatar_url)
  VALUES (
    new.id,
    new.raw_user_meta_data->>'username',
    new.raw_user_meta_data->>'mobile_number',
    new.raw_user_meta_data->>'avatar_url'
  );
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- Enable Realtime for Chat Messages
ALTER PUBLICATION supabase_realtime ADD TABLE public.chat_messages;

-- 5. Storage Policies for "shorts" bucket
-- Note: Re-run this snippet if you create the 'shorts' bucket manually via UI
-- Allow public read access to the shorts bucket
CREATE POLICY "Public Access"
ON storage.objects FOR SELECT
USING ( bucket_id = 'shorts' );

-- Allow authenticated users to upload to the shorts bucket
CREATE POLICY "Auth Upload"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'shorts' 
  AND auth.role() = 'authenticated'
);

-- 6. Emergency Profile Backfill
-- Run this if any existing users are missing from the public.profiles table
INSERT INTO public.profiles (id, username, mobile_number, avatar_url)
SELECT 
  id,
  'user_' || substr(id::text, 1, 6),
  NULL,
  NULL
FROM auth.users
WHERE id NOT IN (SELECT id FROM public.profiles);

-- 7. Profile Updates (Username Cooldown & Avatars)
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS last_username_change TIMESTAMP WITH TIME ZONE;

-- Storage Policies for "avatars" bucket
-- Note: You MUST manually create the 'avatars' bucket in the Supabase Dashboard as Public.
CREATE POLICY "Avatar Public Access"
ON storage.objects FOR SELECT
USING ( bucket_id = 'avatars' );

CREATE POLICY "Avatar Auth Upload"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'avatars' 
  AND auth.role() = 'authenticated'
);

CREATE POLICY "Avatar Auth Update"
ON storage.objects FOR UPDATE
USING (
  bucket_id = 'avatars' 
  AND auth.role() = 'authenticated'
);

CREATE POLICY "Avatar Auth Delete"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'avatars' 
  AND auth.role() = 'authenticated'
);
