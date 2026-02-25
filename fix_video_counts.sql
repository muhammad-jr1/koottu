-- fix_video_counts.sql

-- 1. Ensure columns have a strict default of 0 to prevent NULL math errors
ALTER TABLE public.videos 
ALTER COLUMN likes_count SET DEFAULT 0,
ALTER COLUMN comments_count SET DEFAULT 0,
ALTER COLUMN views_count SET DEFAULT 0;

-- 2. Update all existing NULL values to 0
UPDATE public.videos 
SET likes_count = 0 WHERE likes_count IS NULL;

UPDATE public.videos 
SET comments_count = 0 WHERE comments_count IS NULL;

UPDATE public.videos 
SET views_count = 0 WHERE views_count IS NULL;

-- 3. Recalculate accurate likes count for existing videos
UPDATE public.videos v
SET likes_count = (
  SELECT count(*) FROM public.video_likes vl WHERE vl.video_id = v.id
);

-- 4. Recalculate accurate comments count for existing videos
UPDATE public.videos v
SET comments_count = (
  SELECT count(*) FROM public.video_comments vc WHERE vc.video_id = v.id
);

-- Note: The triggers (increment_likes_count, decrement_likes_count, increment_video_comments_count) 
-- will now work correctly moving forward because the base value will never be NULL.
