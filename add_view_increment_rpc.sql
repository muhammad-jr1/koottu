-- add_view_increment_rpc.sql

-- 1. Create a function to increment the views_count
-- This needs to be SECURITY DEFINER to bypass RLS policies because
-- users might be watching a video they DO NOT own.
CREATE OR REPLACE FUNCTION increment_video_views_count(video_id_param UUID)
RETURNS void AS $$
BEGIN
  UPDATE public.videos
  SET views_count = COALESCE(views_count, 0) + 1
  WHERE id = video_id_param;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
