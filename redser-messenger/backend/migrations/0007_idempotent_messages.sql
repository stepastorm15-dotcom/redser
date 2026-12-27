-- Client-generated IDs make retries idempotent, preventing duplicate messages after lost responses.
ALTER TABLE messages ADD COLUMN client_message_id TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS idx_messages_sender_client_id
    ON messages(sender_id, client_message_id)
    WHERE client_message_id IS NOT NULL;
