-- Migration 003: Recreate episodes table with drop-rate columns
-- Safe to drop — no production data exists yet

DROP TABLE IF EXISTS comments_signal_episodes;

CREATE TABLE comments_signal_episodes (
  episode_id                VARCHAR(128) NOT NULL PRIMARY KEY,  -- {show_id}_e{seq_number}
  show_id                   VARCHAR(64)  NOT NULL,
  episode_code              VARCHAR(16)  NOT NULL,              -- "E12"
  seq_number                INT          NOT NULL,
  starting_hour             INT          DEFAULT NULL,
  total_completions         BIGINT       DEFAULT 0,
  total_drops               BIGINT       DEFAULT 0,
  drop_rate_pct             DECIMAL(6,2) DEFAULT NULL,
  running_avg_drop_rate_pct DECIMAL(6,2) DEFAULT NULL,
  is_drop_flag              TINYINT(1)   DEFAULT 0,            -- 1 when drop_rate > 1.2 * running_avg
  drop_rate_before_fix      DECIMAL(6,2) DEFAULT NULL,
  drop_rate_after_fix       DECIMAL(6,2) DEFAULT NULL,
  air_date                  DATE         DEFAULT NULL,
  updated_at                DATETIME     DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_show_id (show_id),
  INDEX idx_show_seq (show_id, seq_number)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
