-- Migration: Add question_sequence column to quizzes table
-- Run this SQL in your Supabase SQL Editor or via migration tool

-- Add question_sequence column to quizzes table (JSONB type to store array of country codes)
ALTER TABLE quizzes 
ADD COLUMN IF NOT EXISTS question_sequence JSONB DEFAULT '[]'::jsonb;

-- Optional: Add a comment to document the column
COMMENT ON COLUMN quizzes.question_sequence IS 'Array of country codes representing the question sequence for this quiz';

