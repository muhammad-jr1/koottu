-- video_comments table for Koottu

CREATE TABLE public.video_comments (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  video_id UUID REFERENCES public.videos(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  content TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.video_comments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Comments are viewable by everyone."
  ON public.video_comments FOR SELECT
  USING ( true );

CREATE POLICY "Users can insert comments."
  ON public.video_comments FOR INSERT
  WITH CHECK ( auth.uid() = user_id );

CREATE POLICY "Users can delete their own comments."
  ON public.video_comments FOR DELETE
  USING ( auth.uid() = user_id );

-- Function to increment comments_count
CREATE OR REPLACE FUNCTION increment_comments_count()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE public.videos
  SET comments_count = comments_count + 1
  WHERE id = NEW.video_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to call the function after a comment is inserted
CREATE TRIGGER increment_video_comments_count
AFTER INSERT ON public.video_comments
FOR EACH ROW
EXECUTE FUNCTION increment_comments_count();

-- Function to decrement comments_count
CREATE OR REPLACE FUNCTION decrement_comments_count()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE public.videos
  SET comments_count = comments_count - 1
  WHERE id = OLD.video_id;
  RETURN OLD;
END;
$$ LANGUAGE plpgsql;

-- Trigger to call the function after a comment is deleted
CREATE TRIGGER decrement_video_comments_count
AFTER DELETE ON public.video_comments
FOR EACH ROW
EXECUTE FUNCTION decrement_comments_count();
