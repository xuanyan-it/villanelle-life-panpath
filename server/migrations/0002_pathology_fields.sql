-- Migration: Replace gene expression columns with pathology image columns
-- Run: pnpm --filter @thyromet/server db:migrate

-- Add new pathology image columns (nullable initially for migration safety)
ALTER TABLE record ADD COLUMN IF NOT EXISTS image_path TEXT NOT NULL DEFAULT '';
ALTER TABLE record ADD COLUMN IF NOT EXISTS image_filename TEXT NOT NULL DEFAULT '';
ALTER TABLE record ADD COLUMN IF NOT EXISTS image_mime_type TEXT NOT NULL DEFAULT '';

-- Add mask result columns
ALTER TABLE record ADD COLUMN IF NOT EXISTS mask_path TEXT;
ALTER TABLE record ADD COLUMN IF NOT EXISTS overlay_path TEXT;
ALTER TABLE record ADD COLUMN IF NOT EXISTS mask_metadata TEXT;

-- Add evaluation status
ALTER TABLE record ADD COLUMN IF NOT EXISTS evaluation_status TEXT NOT NULL DEFAULT 'pending';

-- Drop old gene expression columns (optional - can keep for rollback)
-- ALTER TABLE record DROP COLUMN IF EXISTS rps4y1;
-- ALTER TABLE record DROP COLUMN IF EXISTS pkhd1l1;
-- ALTER TABLE record DROP COLUMN IF EXISTS crabp1;
-- ALTER TABLE record DROP COLUMN IF EXISTS gapdh;

-- Note: The 'result' column is kept for backward compatibility.
-- For pathology records, mask_path replaces result; for old records, result still works.
