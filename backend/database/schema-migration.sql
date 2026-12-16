-- Run this AFTER restoring your supplied "CAMPUS SHUTTLE.sql" dump.
-- The original users table has no password column. Keep hashes separate from API output.
ALTER TABLE "CAMPUS_SHUTTLE_MANAGEMENT".users
  ADD COLUMN IF NOT EXISTS password_hash text;

-- Existing rows will have NULL password_hash and cannot log in until credentials
-- are provisioned through a secure administrative process or a new registration.
CREATE TABLE IF NOT EXISTS "CAMPUS_SHUTTLE_MANAGEMENT".refresh_tokens (
  token_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  userid INTEGER NOT NULL REFERENCES "CAMPUS_SHUTTLE_MANAGEMENT".users(userid) ON DELETE CASCADE,
  token_hash CHAR(64) NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  revoked_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS refresh_tokens_userid_idx
  ON "CAMPUS_SHUTTLE_MANAGEMENT".refresh_tokens(userid);
CREATE INDEX IF NOT EXISTS refresh_tokens_expires_at_idx
  ON "CAMPUS_SHUTTLE_MANAGEMENT".refresh_tokens(expires_at);


-- The supplied dump defines a non-null FK from bookings.trip_passid to
-- trip_passenger.trip_passid AND another FK from trip_passenger.bookingid
-- back to bookings.bookingid. With both columns NOT NULL, neither table can
-- receive its first row. Keep the useful trip_passenger -> bookings relation
-- and make the reverse pointer optional so a booking can be created first.
ALTER TABLE "CAMPUS_SHUTTLE_MANAGEMENT".bookings
  DROP CONSTRAINT IF EXISTS fk_bookings_trippass;
ALTER TABLE "CAMPUS_SHUTTLE_MANAGEMENT".bookings
  ALTER COLUMN trip_passid DROP NOT NULL;

-- University emails do not fit the original passengers.email varchar(20).
ALTER TABLE "CAMPUS_SHUTTLE_MANAGEMENT".passengers
  ALTER COLUMN email TYPE character varying(100);
