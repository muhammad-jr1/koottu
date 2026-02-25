-- Supabase Schema Update for Koottu Shorts Interactive Features

-- 1. Video Comments Table
CREATE TABLE IF NOT EXISTS public.video_comments (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  video_id UUID REFERENCES public.videos(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  content TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable RLS for video_comments
ALTER TABLE public.video_comments ENABLE ROW LEVEL SECURITY;

-- Allow public read access to comments
CREATE POLICY "Comments are viewable by everyone."
  ON public.video_comments FOR SELECT
  USING ( true );

-- Users can insert their own comments
CREATE POLICY "Users can add comments."
  ON public.video_comments FOR INSERT
  WITH CHECK ( auth.uid() = user_id );

-- Users can delete their own comments
CREATE POLICY "Users can delete their own comments."
  ON public.video_comments FOR DELETE
  USING ( auth.uid() = user_id );

-- 2. Trigger to automatically update comments_count on videos
CREATE OR REPLACE FUNCTION increment_video_comments_count()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE public.videos
  SET comments_count = comments_count + 1
  WHERE id = NEW.video_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_video_comment_added
  AFTER INSERT ON public.video_comments
  FOR EACH ROW EXECUTE PROCEDURE increment_video_comments_count();

CREATE OR REPLACE FUNCTION decrement_video_comments_count()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE public.videos
  SET comments_count = GREATEST(comments_count - 1, 0)
  WHERE id = OLD.video_id;
  RETURN OLD;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_video_comment_deleted
  AFTER DELETE ON public.video_comments
  FOR EACH ROW EXECUTE PROCEDURE decrement_video_comments_count();

-- 3. Trigger to automatically update likes_count on videos
CREATE OR REPLACE FUNCTION increment_video_likes_count()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE public.videos
  SET likes_count = likes_count + 1
  WHERE id = NEW.video_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Drop just in case it exists to avoid conflicts
DROP TRIGGER IF EXISTS on_video_like_added ON public.video_likes;

CREATE TRIGGER on_video_like_added
  AFTER INSERT ON public.video_likes
  FOR EACH ROW EXECUTE PROCEDURE increment_video_likes_count();

CREATE OR REPLACE FUNCTION decrement_video_likes_count()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE public.videos
  SET likes_count = GREATEST(likes_count - 1, 0)
  WHERE id = OLD.video_id;
  RETURN OLD;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_video_like_deleted ON public.video_likes;

CREATE TRIGGER on_video_like_deleted
  AFTER DELETE ON public.video_likes
  FOR EACH ROW EXECUTE PROCEDURE decrement_video_likes_count();
