-- Add sort_order column to power_up_favorites for custom ordering
ALTER TABLE public.power_up_favorites 
ADD COLUMN sort_order INTEGER NOT NULL DEFAULT 0;