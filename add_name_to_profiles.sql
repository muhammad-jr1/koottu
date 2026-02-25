-- add_name_to_profiles.sql

-- 1. Add 'name' (Display Name) column to profiles
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS name TEXT;

-- 2. Add 'last_name_change' column to enforce the "once a week" rule
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS last_name_change TIMESTAMP WITH TIME ZONE;
