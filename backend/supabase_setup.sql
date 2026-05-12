-- ============================================================================
-- SUPABASE SQL SETUP: Civic Issue Reporting & Resolution System
-- ============================================================================
-- Run this ENTIRE script in Supabase SQL Editor (Dashboard → SQL Editor → New Query)
-- ============================================================================


-- ╔══════════════════════════════════════════════════════════════════════════╗
-- ║  1. ENABLE REQUIRED EXTENSIONS                                         ║
-- ╚══════════════════════════════════════════════════════════════════════════╝

CREATE EXTENSION IF NOT EXISTS "pgcrypto";       -- for gen_random_uuid()
CREATE EXTENSION IF NOT EXISTS "moddatetime";    -- for auto-updating updated_at


-- ╔══════════════════════════════════════════════════════════════════════════╗
-- ║  2. CUSTOM TYPES (ENUMS)                                               ║
-- ╚══════════════════════════════════════════════════════════════════════════╝

-- User roles: 'user' by default, 'admin' only set from Supabase dashboard
DO $$ BEGIN
  CREATE TYPE user_role AS ENUM ('user', 'admin');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

-- Issue lifecycle statuses
DO $$ BEGIN
  CREATE TYPE issue_status AS ENUM (
    'Reported',
    'Accepted',
    'Resolving',
    'Resolved',
    'Rejected'
  );
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;


-- ╔══════════════════════════════════════════════════════════════════════════╗
-- ║  3. PROFILES TABLE (User Login + Admin Login)                          ║
-- ╠══════════════════════════════════════════════════════════════════════════╣
-- ║  • Linked 1:1 with Supabase Auth (auth.users)                         ║
-- ║  • role defaults to 'user'                                            ║
-- ║  • Admin role can ONLY be changed from Supabase Dashboard / SQL       ║
-- ╚══════════════════════════════════════════════════════════════════════════╝

CREATE TABLE IF NOT EXISTS profiles (
  id            UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email         TEXT NOT NULL,
  full_name     TEXT,
  phone         TEXT,
  avatar_url    TEXT,
  role          user_role NOT NULL DEFAULT 'user',
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Auto-update updated_at on row change
CREATE OR REPLACE TRIGGER handle_profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION moddatetime(updated_at);

COMMENT ON TABLE profiles IS 'User and admin profiles. Role can ONLY be changed from Supabase Dashboard.';


-- ╔══════════════════════════════════════════════════════════════════════════╗
-- ║  4. AUTO-CREATE PROFILE ON SIGNUP                                      ║
-- ╠══════════════════════════════════════════════════════════════════════════╣
-- ║  When a user signs up via Supabase Auth, a profile row is              ║
-- ║  automatically created with role = 'user'.                             ║
-- ╚══════════════════════════════════════════════════════════════════════════╝

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, avatar_url)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', ''),
    COALESCE(NEW.raw_user_meta_data ->> 'avatar_url', '')
  );
  RETURN NEW;
END;
$$;

-- Drop existing trigger if any, then create
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();


-- ╔══════════════════════════════════════════════════════════════════════════╗
-- ║  5. ISSUES TABLE                                                       ║
-- ╠══════════════════════════════════════════════════════════════════════════╣
-- ║  • Each issue gets a unique UUID (auto-generated)                      ║
-- ║  • Stores image_url, location (text + lat/lng), timestamp              ║
-- ║  • Also stores a human-readable issue_number (auto-increment)          ║
-- ║  • user_id links to the profiles table                                 ║
-- ╚══════════════════════════════════════════════════════════════════════════╝

CREATE TABLE IF NOT EXISTS issues (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  issue_number    BIGINT GENERATED ALWAYS AS IDENTITY UNIQUE,  -- human-readable unique ID (e.g. #1, #2, #3)
  user_id         UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  image_url       TEXT,
  location        TEXT NOT NULL,
  latitude        DOUBLE PRECISION,
  longitude       DOUBLE PRECISION,
  category        TEXT NOT NULL,
  description     TEXT,
  status          issue_status NOT NULL DEFAULT 'Reported',
  confidence      DOUBLE PRECISION DEFAULT 0.0,
  admin_remarks   TEXT,                           -- admin can add remarks when updating
  resolved_at     TIMESTAMPTZ,                    -- timestamp when issue was resolved
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Auto-update updated_at on row change
CREATE OR REPLACE TRIGGER handle_issues_updated_at
  BEFORE UPDATE ON issues
  FOR EACH ROW
  EXECUTE FUNCTION moddatetime(updated_at);

-- Index for fast lookups
CREATE INDEX IF NOT EXISTS idx_issues_user_id   ON issues(user_id);
CREATE INDEX IF NOT EXISTS idx_issues_status    ON issues(status);
CREATE INDEX IF NOT EXISTS idx_issues_category  ON issues(category);
CREATE INDEX IF NOT EXISTS idx_issues_created   ON issues(created_at DESC);

COMMENT ON TABLE issues IS 'Civic issues reported by users. Each issue has a unique UUID and auto-incrementing issue_number.';


-- ╔══════════════════════════════════════════════════════════════════════════╗
-- ║  6. ISSUE IMAGES TABLE (multiple images per issue)                     ║
-- ╠══════════════════════════════════════════════════════════════════════════╣
-- ║  Allows attaching multiple images to a single issue.                   ║
-- ╚══════════════════════════════════════════════════════════════════════════╝

CREATE TABLE IF NOT EXISTS issue_images (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  issue_id    UUID NOT NULL REFERENCES issues(id) ON DELETE CASCADE,
  image_url   TEXT NOT NULL,
  caption     TEXT,
  uploaded_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_issue_images_issue ON issue_images(issue_id);

COMMENT ON TABLE issue_images IS 'Additional images attached to an issue.';


-- ╔══════════════════════════════════════════════════════════════════════════╗
-- ║  7. ISSUE STATUS HISTORY (audit trail)                                 ║
-- ╠══════════════════════════════════════════════════════════════════════════╣
-- ║  Every status change is logged so users can see the full timeline.     ║
-- ║  This ensures admin changes are visible to users.                      ║
-- ╚══════════════════════════════════════════════════════════════════════════╝

CREATE TABLE IF NOT EXISTS issue_status_history (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  issue_id        UUID NOT NULL REFERENCES issues(id) ON DELETE CASCADE,
  old_status      issue_status,
  new_status      issue_status NOT NULL,
  changed_by      UUID REFERENCES profiles(id),     -- who made the change
  remarks         TEXT,
  changed_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_status_history_issue ON issue_status_history(issue_id);

COMMENT ON TABLE issue_status_history IS 'Audit log of all status changes. Admin changes are tracked here and visible to users.';


-- ╔══════════════════════════════════════════════════════════════════════════╗
-- ║  8. AUTO-LOG STATUS CHANGES (Trigger)                                  ║
-- ╠══════════════════════════════════════════════════════════════════════════╣
-- ║  Automatically logs every status change to issue_status_history.       ║
-- ║  Also sets resolved_at when status changes to 'Resolved'.             ║
-- ╚══════════════════════════════════════════════════════════════════════════╝

CREATE OR REPLACE FUNCTION public.log_issue_status_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Only log if status actually changed
  IF OLD.status IS DISTINCT FROM NEW.status THEN
    INSERT INTO issue_status_history (issue_id, old_status, new_status, changed_by, remarks)
    VALUES (
      NEW.id,
      OLD.status,
      NEW.status,
      auth.uid(),          -- captures who made the change
      NEW.admin_remarks
    );

    -- Set resolved_at timestamp when marked as Resolved
    IF NEW.status = 'Resolved' THEN
      NEW.resolved_at := now();
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_issue_status_change ON issues;
CREATE TRIGGER on_issue_status_change
  BEFORE UPDATE ON issues
  FOR EACH ROW
  EXECUTE FUNCTION public.log_issue_status_change();


-- ╔══════════════════════════════════════════════════════════════════════════╗
-- ║  9. ROW LEVEL SECURITY (RLS) POLICIES                                 ║
-- ╠══════════════════════════════════════════════════════════════════════════╣
-- ║  • Users can only see/create their own issues                         ║
-- ║  • Admins can see and update ALL issues                               ║
-- ║  • Nobody can change their own role (admin set from Supabase only)    ║
-- ╚══════════════════════════════════════════════════════════════════════════╝

-- ── Helper: check if current user is admin ─────────────────────────────
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
$$;


-- ────────────────────────────────────────────────────────────────────────
-- PROFILES RLS
-- ────────────────────────────────────────────────────────────────────────
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- Users can read their own profile
CREATE POLICY "Users can view own profile"
  ON profiles FOR SELECT
  USING (auth.uid() = id);

-- Admins can view all profiles
CREATE POLICY "Admins can view all profiles"
  ON profiles FOR SELECT
  USING (public.is_admin());

-- Users can update their own profile (but NOT the role field)
CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (
    auth.uid() = id
    AND role = (SELECT role FROM profiles WHERE id = auth.uid())  -- prevent role change
  );

-- Block all role changes from the application level
-- (Admin role can ONLY be set via Supabase Dashboard SQL Editor)
CREATE OR REPLACE FUNCTION public.prevent_role_change()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF OLD.role IS DISTINCT FROM NEW.role THEN
    -- Only allow if the change comes from a service_role key (dashboard/backend)
    -- In Supabase, auth.uid() is NULL when using service_role key
    IF auth.uid() IS NOT NULL THEN
      RAISE EXCEPTION 'Role changes are not allowed from the application. Use Supabase Dashboard.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS prevent_profile_role_change ON profiles;
CREATE TRIGGER prevent_profile_role_change
  BEFORE UPDATE ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_role_change();


-- ────────────────────────────────────────────────────────────────────────
-- ISSUES RLS
-- ────────────────────────────────────────────────────────────────────────
ALTER TABLE issues ENABLE ROW LEVEL SECURITY;

-- Users can view their own issues
CREATE POLICY "Users can view own issues"
  ON issues FOR SELECT
  USING (auth.uid() = user_id);

-- Admins can view ALL issues
CREATE POLICY "Admins can view all issues"
  ON issues FOR SELECT
  USING (public.is_admin());

-- Users can create issues (assigned to themselves)
CREATE POLICY "Users can create issues"
  ON issues FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Only admins can update issues (status changes, remarks, etc.)
CREATE POLICY "Admins can update any issue"
  ON issues FOR UPDATE
  USING (public.is_admin());

-- Users can also update their own issue description/images (not status)
CREATE POLICY "Users can update own issue details"
  ON issues FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (
    auth.uid() = user_id
    AND status = (SELECT status FROM issues WHERE id = issues.id)  -- prevent status change by user
  );


-- ────────────────────────────────────────────────────────────────────────
-- ISSUE IMAGES RLS
-- ────────────────────────────────────────────────────────────────────────
ALTER TABLE issue_images ENABLE ROW LEVEL SECURITY;

-- Users can view images of their own issues
CREATE POLICY "Users can view own issue images"
  ON issue_images FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM issues WHERE issues.id = issue_images.issue_id AND issues.user_id = auth.uid()
    )
  );

-- Admins can view all images
CREATE POLICY "Admins can view all issue images"
  ON issue_images FOR SELECT
  USING (public.is_admin());

-- Users can add images to their own issues
CREATE POLICY "Users can add images to own issues"
  ON issue_images FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM issues WHERE issues.id = issue_images.issue_id AND issues.user_id = auth.uid()
    )
  );


-- ────────────────────────────────────────────────────────────────────────
-- STATUS HISTORY RLS
-- ────────────────────────────────────────────────────────────────────────
ALTER TABLE issue_status_history ENABLE ROW LEVEL SECURITY;

-- Users can view status history of their own issues
CREATE POLICY "Users can view own issue history"
  ON issue_status_history FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM issues WHERE issues.id = issue_status_history.issue_id AND issues.user_id = auth.uid()
    )
  );

-- Admins can view all history
CREATE POLICY "Admins can view all history"
  ON issue_status_history FOR SELECT
  USING (public.is_admin());


-- ╔══════════════════════════════════════════════════════════════════════════╗
-- ║  10. ENABLE SUPABASE REALTIME                                          ║
-- ╠══════════════════════════════════════════════════════════════════════════╣
-- ║  Admin changes to issues will be pushed to connected users in          ║
-- ║  real-time via Supabase Realtime subscriptions.                        ║
-- ╚══════════════════════════════════════════════════════════════════════════╝

ALTER PUBLICATION supabase_realtime ADD TABLE issues;
ALTER PUBLICATION supabase_realtime ADD TABLE issue_status_history;


-- ╔══════════════════════════════════════════════════════════════════════════╗
-- ║  11. STORAGE BUCKET SETUP (run separately in Dashboard if needed)      ║
-- ╚══════════════════════════════════════════════════════════════════════════╝
-- Go to Supabase Dashboard → Storage → Create bucket:
--   Name: issue-images
--   Public: ON
--
-- Then add this storage policy (Dashboard → Storage → Policies):
--   Allow authenticated users to upload to issue-images bucket
--   Allow public read access to issue-images bucket


-- ╔══════════════════════════════════════════════════════════════════════════╗
-- ║  12. ADMIN MANAGEMENT QUERIES (run from Supabase SQL Editor ONLY)      ║
-- ╚══════════════════════════════════════════════════════════════════════════╝

-- ┌─────────────────────────────────────────────────────────────────┐
-- │  PROMOTE A USER TO ADMIN (run this in SQL Editor)              │
-- │  Replace the email with the actual admin's email               │
-- └─────────────────────────────────────────────────────────────────┘
-- UPDATE profiles SET role = 'admin' WHERE email = 'admin@example.com';

-- ┌─────────────────────────────────────────────────────────────────┐
-- │  DEMOTE AN ADMIN BACK TO USER                                  │
-- └─────────────────────────────────────────────────────────────────┘
-- UPDATE profiles SET role = 'user' WHERE email = 'admin@example.com';

-- ┌─────────────────────────────────────────────────────────────────┐
-- │  VIEW ALL ADMINS                                               │
-- └─────────────────────────────────────────────────────────────────┘
-- SELECT id, email, full_name, role, created_at FROM profiles WHERE role = 'admin';


-- ╔══════════════════════════════════════════════════════════════════════════╗
-- ║  13. USEFUL QUERIES FOR THE APPLICATION                                ║
-- ╚══════════════════════════════════════════════════════════════════════════╝

-- ┌─────────────────────────────────────────────────────────────────┐
-- │  GET USER'S ISSUES WITH STATUS HISTORY                         │
-- └─────────────────────────────────────────────────────────────────┘
-- SELECT
--   i.*,
--   COALESCE(
--     json_agg(
--       json_build_object(
--         'old_status', sh.old_status,
--         'new_status', sh.new_status,
--         'remarks', sh.remarks,
--         'changed_at', sh.changed_at
--       ) ORDER BY sh.changed_at DESC
--     ) FILTER (WHERE sh.id IS NOT NULL),
--     '[]'
--   ) AS status_history
-- FROM issues i
-- LEFT JOIN issue_status_history sh ON sh.issue_id = i.id
-- WHERE i.user_id = '<USER_UUID>'
-- GROUP BY i.id
-- ORDER BY i.created_at DESC;

-- ┌─────────────────────────────────────────────────────────────────┐
-- │  ADMIN: GET ALL ISSUES WITH STATS                              │
-- └─────────────────────────────────────────────────────────────────┘
-- SELECT
--   status,
--   COUNT(*) as count
-- FROM issues
-- GROUP BY status;

-- ┌─────────────────────────────────────────────────────────────────┐
-- │  ADMIN: UPDATE ISSUE STATUS                                    │
-- └─────────────────────────────────────────────────────────────────┘
-- UPDATE issues
-- SET status = 'Resolved', admin_remarks = 'Fixed by municipal team'
-- WHERE id = '<ISSUE_UUID>';

-- ┌─────────────────────────────────────────────────────────────────┐
-- │  GET ISSUE DETAILS WITH ALL IMAGES                              │
-- └─────────────────────────────────────────────────────────────────┘
-- SELECT
--   i.*,
--   COALESCE(
--     json_agg(
--       json_build_object('image_url', img.image_url, 'caption', img.caption)
--     ) FILTER (WHERE img.id IS NOT NULL),
--     '[]'
--   ) AS images
-- FROM issues i
-- LEFT JOIN issue_images img ON img.issue_id = i.id
-- WHERE i.id = '<ISSUE_UUID>'
-- GROUP BY i.id;


-- ╔══════════════════════════════════════════════════════════════════════════╗
-- ║  ✅ SETUP COMPLETE                                                     ║
-- ╚══════════════════════════════════════════════════════════════════════════╝
-- Next steps:
-- 1. Run this SQL in Supabase Dashboard → SQL Editor
-- 2. Create 'issue-images' storage bucket (Dashboard → Storage)
-- 3. Enable Email Auth (Dashboard → Authentication → Providers)
-- 4. Promote your first admin:
--    UPDATE profiles SET role = 'admin' WHERE email = 'your-admin@email.com';
