ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "password_reset_token_hash" text;
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "password_reset_expires_at" timestamp;
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "password_changed_at" timestamp;
