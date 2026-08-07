-- Job Application Tracker — database schema.
--
-- Run this in your Supabase project: Dashboard → SQL Editor → New Query → Paste → Run.
-- The whole script is idempotent: safe to re-run on an existing database, and it
-- migrates older installs (which lacked the columns and tables added below).

-- ---------------------------------------------------------------------------
-- applications
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS applications (
  id               UUID        DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id          UUID        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  company          TEXT        NOT NULL,
  role             TEXT        NOT NULL,
  status           TEXT        NOT NULL DEFAULT 'Applied',
  date_applied     DATE,
  next_follow_up   DATE,
  notes            TEXT,
  job_url          TEXT,
  interview_date   DATE,
  interview_time   TEXT,
  resume_url       TEXT,
  cover_letter_url TEXT,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Columns added after the first release.
ALTER TABLE applications ADD COLUMN IF NOT EXISTS location      TEXT;
ALTER TABLE applications ADD COLUMN IF NOT EXISTS salary        TEXT;
ALTER TABLE applications ADD COLUMN IF NOT EXISTS contact_name  TEXT;
ALTER TABLE applications ADD COLUMN IF NOT EXISTS contact_email TEXT;
ALTER TABLE applications ADD COLUMN IF NOT EXISTS source        TEXT;

-- Keep the status vocabulary enforced at the database level so a bad client
-- cannot poison analytics with unknown values.
ALTER TABLE applications DROP CONSTRAINT IF EXISTS applications_status_check;
ALTER TABLE applications
  ADD CONSTRAINT applications_status_check
  CHECK (status IN ('Saved', 'Applied', 'Interview', 'Offer', 'Rejected', 'Withdrawn'));

CREATE INDEX IF NOT EXISTS idx_applications_user_id
  ON applications(user_id);
CREATE INDEX IF NOT EXISTS idx_applications_user_created
  ON applications(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_applications_user_follow_up
  ON applications(user_id, next_follow_up)
  WHERE next_follow_up IS NOT NULL;

ALTER TABLE applications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can read own applications" ON applications;
CREATE POLICY "Users can read own applications"
  ON applications FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own applications" ON applications;
CREATE POLICY "Users can insert own applications"
  ON applications FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own applications" ON applications;
CREATE POLICY "Users can update own applications"
  ON applications FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own applications" ON applications;
CREATE POLICY "Users can delete own applications"
  ON applications FOR DELETE
  USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE TRIGGER set_updated_at
  BEFORE UPDATE ON applications
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ---------------------------------------------------------------------------
-- application_events — the activity timeline
-- ---------------------------------------------------------------------------
-- Every meaningful change to an application appends a row here. The detail page
-- renders these instead of the hardcoded sample timeline it used to show.

CREATE TABLE IF NOT EXISTS application_events (
  id             UUID        DEFAULT gen_random_uuid() PRIMARY KEY,
  application_id UUID        NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
  user_id        UUID        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  kind           TEXT        NOT NULL,
  title          TEXT        NOT NULL,
  detail         TEXT,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE application_events DROP CONSTRAINT IF EXISTS application_events_kind_check;
ALTER TABLE application_events
  ADD CONSTRAINT application_events_kind_check
  CHECK (kind IN ('created', 'status_changed', 'note', 'follow_up', 'interview', 'document', 'updated'));

CREATE INDEX IF NOT EXISTS idx_application_events_application
  ON application_events(application_id, created_at DESC);

ALTER TABLE application_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can read own events" ON application_events;
CREATE POLICY "Users can read own events"
  ON application_events FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own events" ON application_events;
CREATE POLICY "Users can insert own events"
  ON application_events FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own events" ON application_events;
CREATE POLICY "Users can delete own events"
  ON application_events FOR DELETE
  USING (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- Storage: documents bucket
-- ---------------------------------------------------------------------------
-- PRIVATE on purpose. The bucket used to be public, which meant anyone holding
-- a resume URL could read it without signing in. The app now issues short-lived
-- signed URLs instead.

INSERT INTO storage.buckets (id, name, public)
VALUES ('documents', 'documents', false)
ON CONFLICT (id) DO UPDATE SET public = false;

DROP POLICY IF EXISTS "Users can upload own documents" ON storage.objects;
CREATE POLICY "Users can upload own documents"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'documents' AND auth.uid()::text = (storage.foldername(name))[1]);

DROP POLICY IF EXISTS "Users can read own documents" ON storage.objects;
CREATE POLICY "Users can read own documents"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'documents' AND auth.uid()::text = (storage.foldername(name))[1]);

DROP POLICY IF EXISTS "Users can update own documents" ON storage.objects;
CREATE POLICY "Users can update own documents"
  ON storage.objects FOR UPDATE
  USING (bucket_id = 'documents' AND auth.uid()::text = (storage.foldername(name))[1]);

DROP POLICY IF EXISTS "Users can delete own documents" ON storage.objects;
CREATE POLICY "Users can delete own documents"
  ON storage.objects FOR DELETE
  USING (bucket_id = 'documents' AND auth.uid()::text = (storage.foldername(name))[1]);
