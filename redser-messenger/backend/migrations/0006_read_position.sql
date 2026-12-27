-- Store a precise read position even when multiple messages share a timestamp.
ALTER TABLE conversation_reads
ADD COLUMN last_read_rowid INTEGER NOT NULL DEFAULT 0;
