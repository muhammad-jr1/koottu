-- Supabase Schema Update for User Follows

-- 1. Profile Followers Table
CREATE TABLE IF NOT EXISTS public.profile_followers (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  follower_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  following_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  UNIQUE(follower_id, following_id) -- A user can only follow another user once
);

-- Enable RLS
ALTER TABLE public.profile_followers ENABLE ROW LEVEL SECURITY;

-- Allow public read access to followers
CREATE POLICY "Followers are viewable by everyone."
  ON public.profile_followers FOR SELECT
  USING ( true );

-- Users can follow someone else
CREATE POLICY "Users can follow someone."
  ON public.profile_followers FOR INSERT
  WITH CHECK ( auth.uid() = follower_id AND auth.uid() != following_id );

-- Users can unfollow someone else
CREATE POLICY "Users can unfollow someone."
  ON public.profile_followers FOR DELETE
  USING ( auth.uid() = follower_id );

-- 2. Add follower counts to profiles (optional but recommended for fast UI)
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS followers_count INTEGER DEFAULT 0;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS following_count INTEGER DEFAULT 0;

-- 3. Triggers to maintain counts
CREATE OR REPLACE FUNCTION increment_follower_counts()
RETURNS TRIGGER AS $$
BEGIN
  -- Increment following count for the follower
  UPDATE public.profiles
  SET following_count = following_count + 1
  WHERE id = NEW.follower_id;
  
  -- Increment follower count for the person being followed
  UPDATE public.profiles
  SET followers_count = followers_count + 1
  WHERE id = NEW.following_id;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_follow_added ON public.profile_followers;

CREATE TRIGGER on_follow_added
  AFTER INSERT ON public.profile_followers
  FOR EACH ROW EXECUTE PROCEDURE increment_follower_counts();

CREATE OR REPLACE FUNCTION decrement_follower_counts()
RETURNS TRIGGER AS $$
BEGIN
  -- Decrement following count for the follower
  UPDATE public.profiles
  SET following_count = GREATEST(following_count - 1, 0)
  WHERE id = OLD.follower_id;
  
  -- Decrement follower count for the person being followed
  UPDATE public.profiles
  SET followers_count = GREATEST(followers_count - 1, 0)
  WHERE id = OLD.following_id;
  
  RETURN OLD;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_follow_removed ON public.profile_followers;

CREATE TRIGGER on_follow_removed
  AFTER DELETE ON public.profile_followers
  FOR EACH ROW EXECUTE PROCEDURE decrement_follower_counts();
