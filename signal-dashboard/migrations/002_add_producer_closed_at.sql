-- Add producer_closed_at column to track when producer resolved (before SO approval)
ALTER TABLE comments_signal_issues
  ADD COLUMN producer_closed_at DATETIME NULL DEFAULT NULL
  AFTER writer_closed_at;
