CREATE TABLE IF NOT EXISTS login_attempt_limits (
  identifier_hash varchar(64) PRIMARY KEY,
  max_attempts integer NOT NULL CHECK (max_attempts > 0),
  failed_attempts integer NOT NULL DEFAULT 0 CHECK (failed_attempts >= 0),
  window_started_at timestamptz NOT NULL DEFAULT now(),
  locked_until timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_login_attempt_limits_locked_until
  ON login_attempt_limits(locked_until);
