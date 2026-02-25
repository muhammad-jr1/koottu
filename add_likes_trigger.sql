-- likes_schema.sql

-- Function to increment likes_count
CREATE OR REPLACE FUNCTION increment_likes_count()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE public.videos
  SET likes_count = likes_count + 1
  WHERE id = NEW.video_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to call increment function on insert
DROP TRIGGER IF EXISTS on_video_like_added ON public.video_likes;
CREATE TRIGGER on_video_like_added
  AFTER INSERT ON public.video_likes
  FOR EACH ROW
  EXECUTE FUNCTION increment_likes_count();


-- Function to decrement likes_count
CREATE OR REPLACE FUNCTION decrement_likes_count()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE public.videos
  SET likes_count = GREATEST(likes_count - 1, 0)
  WHERE id = OLD.video_id;
  RETURN OLD;
END;
$$ LANGUAGE plpgsql;

-- Trigger to call decrement function on delete
DROP TRIGGER IF EXISTS on_video_like_removed ON public.video_likes;
CREATE TRIGGER on_video_like_removed
  AFTER DELETE ON public.video_likes
  FOR EACH ROW
  EXECUTE FUNCTION decrement_likes_count();
