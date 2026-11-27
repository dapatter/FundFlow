CREATE INDEX IF NOT EXISTS idx_contacts_source_email
ON contacts ((COALESCE(source, '')), email);