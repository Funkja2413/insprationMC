CREATE TABLE IF NOT EXISTS library_user_folders (
  id text PRIMARY KEY,
  owner user_profile NOT NULL,
  collection text NOT NULL,
  folders jsonb NOT NULL DEFAULT '[]'::jsonb,
  _created_at timestamptz(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  _created_by user_profile DEFAULT CASE WHEN nullif(current_setting('app.user_id', true), '') IS NULL
    THEN NULL ELSE ROW(current_setting('app.user_id', true))::user_profile END,
  _updated_at timestamptz(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  _updated_by user_profile DEFAULT CASE WHEN nullif(current_setting('app.user_id', true), '') IS NULL
    THEN NULL ELSE ROW(current_setting('app.user_id', true))::user_profile END
);
COMMENT ON COLUMN library_user_folders.folders IS '@type {"type":"array","items":{"type":"object","properties":{"id":{"type":"string"},"name":{"type":"string"},"caseIds":{"type":"array","items":{"type":"string"}}}}}';
ALTER TABLE library_user_folders ENABLE ROW LEVEL SECURITY;
CREATE POLICY service_role_bypass_policy ON library_user_folders TO service_role USING (true);
CREATE POLICY read_own_folders ON library_user_folders FOR SELECT TO authenticated
  USING ((owner).user_id = nullif(current_setting('app.user_id', true), ''));
CREATE POLICY insert_own_folders ON library_user_folders FOR INSERT TO authenticated
  WITH CHECK ((owner).user_id = nullif(current_setting('app.user_id', true), ''));
CREATE POLICY update_own_folders ON library_user_folders FOR UPDATE TO authenticated
  USING ((owner).user_id = nullif(current_setting('app.user_id', true), ''))
  WITH CHECK ((owner).user_id = nullif(current_setting('app.user_id', true), ''));
