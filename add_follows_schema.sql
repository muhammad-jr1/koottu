-- user_follows table for Koottu

CREATE TABLE public.user_follows (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  follower_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  following_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  UNIQUE(follower_id, following_id)
);

ALTER TABLE public.user_follows ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Follows are viewable by everyone."
  ON public.user_follows FOR SELECT
  USING ( true );

CREATE POLICY "Users can follow others."
  ON public.user_follows FOR INSERT
  WITH CHECK ( auth.uid() = follower_id );

CREATE POLICY "Users can unfollow others."
  ON public.user_follows FOR DELETE
  USING ( auth.uid() = follower_id );
