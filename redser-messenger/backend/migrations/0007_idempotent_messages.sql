-- Client-generated IDs make retries idempotent within each conversation.
ALTER TABLE messages ADD COLUMN client_message_id TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS idx_messages_conversation_sender_client_id
    ON messages(conversation_id, sender_id, client_message_id)
    WHERE client_message_id IS NOT NULL;
