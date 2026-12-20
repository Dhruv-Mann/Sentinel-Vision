-- ============================================================
-- Sentinel Vision: database schema, security policies, storage
-- ============================================================
-- Run the whole file in the Supabase SQL Editor. It is safe to run again, and
-- it upgrades a database created by an older version of this file.
--
-- UPGRADING A LIVE SITE: deploy the app first, then run this. Two steps here
-- break the old app, though not the new one:
--   * the "resumes" bucket becomes private
--   * analytics_events.ip_address is dropped, which permanently erases any
--     viewer IP addresses that are still stored
-- ============================================================

BEGIN;

-- ------------------------------------------------------------
-- 1. Tables
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.resumes (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id        UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  file_url       TEXT NOT NULL,                   -- identifies the object in the "resumes" bucket
  title          TEXT NOT NULL DEFAULT 'Untitled Resume',
  slug           TEXT UNIQUE,                     -- /view/<slug>; NULL means /view/<id>
  notify_on_view BOOLEAN NOT NULL DEFAULT true,
  expires_at     TIMESTAMPTZ,                     -- NULL means the link never expires
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.analytics_events (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  resume_id        UUID NOT NULL REFERENCES public.resumes(id) ON DELETE CASCADE,
  event_type       TEXT NOT NULL CHECK (event_type IN ('view', 'scroll', 'exit')),
  city             TEXT,
  country          TEXT,
  device_type      TEXT,
  browser          TEXT,
  os               TEXT,
  duration_seconds INTEGER DEFAULT 0 CHECK (duration_seconds >= 0),
  timestamp        TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Columns that older versions did not have
ALTER TABLE public.resumes ADD COLUMN IF NOT EXISTS slug TEXT UNIQUE;
ALTER TABLE public.resumes ADD COLUMN IF NOT EXISTS notify_on_view BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE public.resumes ADD COLUMN IF NOT EXISTS expires_at TIMESTAMPTZ;
ALTER TABLE public.analytics_events ADD COLUMN IF NOT EXISTS browser TEXT;
ALTER TABLE public.analytics_events ADD COLUMN IF NOT EXISTS os TEXT;

-- Viewer IP addresses were stored but never shown. Nothing needs them.
ALTER TABLE public.analytics_events DROP COLUMN IF EXISTS ip_address;

CREATE INDEX IF NOT EXISTS idx_resumes_user_id ON public.resumes(user_id);
CREATE INDEX IF NOT EXISTS idx_analytics_resume_ts
  ON public.analytics_events(resume_id, timestamp DESC);

-- Users write to "resumes" straight from the browser, so the limits have to
-- live here too. NOT VALID skips rows that already exist.
ALTER TABLE public.resumes DROP CONSTRAINT IF EXISTS resumes_title_length;
ALTER TABLE public.resumes ADD CONSTRAINT resumes_title_length
  CHECK (char_length(title) BETWEEN 1 AND 300) NOT VALID;

-- A slug shaped like a UUID could stand in for a resume that was deleted.
ALTER TABLE public.resumes DROP CONSTRAINT IF EXISTS resumes_slug_format;
ALTER TABLE public.resumes ADD CONSTRAINT resumes_slug_format
  CHECK (
    char_length(slug) <= 300
    AND slug ~ '^[a-z0-9-]+$'
    AND slug !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
  ) NOT VALID;

-- ------------------------------------------------------------
-- 2. Row-level security
-- ------------------------------------------------------------
-- Signed-out visitors get no access at all. The public resume page and
-- /api/track run on the server with the service-role key, which bypasses this.
ALTER TABLE public.resumes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.analytics_events ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.resumes, public.analytics_events FROM anon;

-- ---------- resumes: owners only ----------
DROP POLICY IF EXISTS "Users can view own resumes" ON public.resumes;
CREATE POLICY "Users can view own resumes"
  ON public.resumes FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id);

-- file_url must point into the user's own storage folder
DROP POLICY IF EXISTS "Users can insert own resumes" ON public.resumes;
CREATE POLICY "Users can insert own resumes"
  ON public.resumes FOR INSERT TO authenticated
  WITH CHECK (
    (SELECT auth.uid()) = user_id
    AND file_url LIKE '%/storage/v1/object/public/resumes/' || (SELECT auth.uid())::text || '/%'
  );

DROP POLICY IF EXISTS "Users can update own resumes" ON public.resumes;
CREATE POLICY "Users can update own resumes"
  ON public.resumes FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

-- Only these columns can be edited. file_url and user_id cannot.
REVOKE UPDATE ON public.resumes FROM authenticated;
GRANT UPDATE (title, slug, expires_at, notify_on_view) ON public.resumes TO authenticated;

DROP POLICY IF EXISTS "Users can delete own resumes" ON public.resumes;
CREATE POLICY "Users can delete own resumes"
  ON public.resumes FOR DELETE TO authenticated
  USING ((SELECT auth.uid()) = user_id);

-- ---------- analytics_events: owners can read and delete, never write ----------
DROP POLICY IF EXISTS "Users can view analytics for own resumes" ON public.analytics_events;
CREATE POLICY "Users can view analytics for own resumes"
  ON public.analytics_events FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.resumes
      WHERE resumes.id = analytics_events.resume_id
        AND resumes.user_id = (SELECT auth.uid())
    )
  );

DROP POLICY IF EXISTS "Users can delete analytics for own resumes" ON public.analytics_events;
CREATE POLICY "Users can delete analytics for own resumes"
  ON public.analytics_events FOR DELETE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.resumes
      WHERE resumes.id = analytics_events.resume_id
        AND resumes.user_id = (SELECT auth.uid())
    )
  );

-- Older versions let anyone with the public key insert fake views.
DROP POLICY IF EXISTS "Allow anonymous inserts" ON public.analytics_events;
DROP POLICY IF EXISTS "Anyone can insert analytics events" ON public.analytics_events;
REVOKE INSERT, UPDATE ON public.analytics_events FROM authenticated;

-- ------------------------------------------------------------
-- 3. Storage: a private "resumes" bucket, PDFs only, 10 MB each
-- ------------------------------------------------------------
-- Private is what makes expiry and "turn off link" real. With a public bucket
-- the file's own URL kept working after the link was switched off.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  VALUES ('resumes', 'resumes', false, 10485760, ARRAY['application/pdf'])
  ON CONFLICT (id) DO UPDATE SET
    public = EXCLUDED.public,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

-- This policy also let anyone list every file in the bucket.
DROP POLICY IF EXISTS "Public read access for resumes" ON storage.objects;

DROP POLICY IF EXISTS "Users can read own resume files" ON storage.objects;
CREATE POLICY "Users can read own resume files"
  ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'resumes' AND (SELECT auth.uid())::text = (storage.foldername(name))[1]);

DROP POLICY IF EXISTS "Users can upload own resumes" ON storage.objects;
CREATE POLICY "Users can upload own resumes"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'resumes' AND (SELECT auth.uid())::text = (storage.foldername(name))[1]);

DROP POLICY IF EXISTS "Users can delete own resume files" ON storage.objects;
CREATE POLICY "Users can delete own resume files"
  ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'resumes' AND (SELECT auth.uid())::text = (storage.foldername(name))[1]);

COMMIT;

-- ------------------------------------------------------------
-- Optional check: PDFs left behind by resumes deleted in older versions, which
-- removed the row but not the file. Delete any hits under Storage > resumes,
-- not with SQL (SQL would remove the record but keep the file).
-- ------------------------------------------------------------
-- SELECT o.name, o.created_at
--   FROM storage.objects o
--  WHERE o.bucket_id = 'resumes'
--    AND NOT EXISTS (
--      SELECT 1 FROM public.resumes r WHERE r.file_url LIKE '%/' || o.name
--    );
