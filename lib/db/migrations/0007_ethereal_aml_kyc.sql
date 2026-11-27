ALTER TABLE ethereal_pitch_deck_requests
ADD COLUMN IF NOT EXISTS kyc_data json,
ADD COLUMN IF NOT EXISTS kyc_submitted_at timestamp;