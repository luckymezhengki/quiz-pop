-- Migration: Add quiz_type column to quizzes table
-- Run this SQL in your Supabase SQL Editor or via migration tool

-- Add quiz_type column to quizzes table (TEXT type to store quiz type)
ALTER TABLE quizzes 
ADD COLUMN IF NOT EXISTS quiz_type TEXT DEFAULT 'flag_identification';

-- Optional: Add a comment to document the column
COMMENT ON COLUMN quizzes.quiz_type IS 'Type of quiz: flag_identification or pbb_edition';

