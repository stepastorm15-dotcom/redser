CREATE TABLE IF NOT EXISTS api_rate_limits (
    rate_key TEXT NOT NULL,
    bucket INTEGER NOT NULL,
    request_count INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (rate_key, bucket)
);
CREATE INDEX IF NOT EXISTS idx_api_rate_limits_bucket ON api_rate_limits(bucket);
