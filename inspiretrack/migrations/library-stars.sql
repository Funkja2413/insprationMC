BEGIN;

CREATE TABLE IF NOT EXISTS library_star_event (
  id bigserial PRIMARY KEY,
  case_id text NOT NULL REFERENCES library_case(id),
  actor user_profile NOT NULL,
  active boolean NOT NULL,
  request_id uuid NOT NULL,
  _created_at timestamptz(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  _created_by user_profile DEFAULT CASE WHEN nullif(current_setting('app.user_id', true), '') IS NULL
    THEN NULL ELSE ROW(current_setting('app.user_id', true))::user_profile END,
  _updated_at timestamptz(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  _updated_by user_profile DEFAULT CASE WHEN nullif(current_setting('app.user_id', true), '') IS NULL
    THEN NULL ELSE ROW(current_setting('app.user_id', true))::user_profile END
);

CREATE UNIQUE INDEX IF NOT EXISTS library_star_event_request_idx
  ON library_star_event (((actor).user_id), request_id);
CREATE INDEX IF NOT EXISTS library_star_event_latest_idx
  ON library_star_event (case_id, ((actor).user_id), id DESC);

ALTER TABLE library_star_event ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS service_role_bypass_policy ON library_star_event;
CREATE POLICY service_role_bypass_policy ON library_star_event
  TO service_role USING (true);

DROP POLICY IF EXISTS read_own_events ON library_star_event;
CREATE POLICY read_own_events ON library_star_event FOR SELECT TO authenticated
  USING ((actor).user_id = nullif(current_setting('app.user_id', true), ''));

DROP POLICY IF EXISTS append_own_stars ON library_star_event;
CREATE POLICY append_own_stars ON library_star_event FOR INSERT TO authenticated WITH CHECK (
  (actor).user_id = nullif(current_setting('app.user_id', true), '')
  AND 'case_marker' = ANY(string_to_array(current_setting('app.role_ids', true), ','))
);

DROP POLICY IF EXISTS block_client_update ON library_star_event;
CREATE POLICY block_client_update ON library_star_event FOR UPDATE TO authenticated USING (false);

DROP POLICY IF EXISTS block_client_delete ON library_star_event;
CREATE POLICY block_client_delete ON library_star_event FOR DELETE TO authenticated USING (false);

-- Browsers may see the current star total and the IDs used by UserDisplay.
-- Individual events and audit metadata remain subject to the table's own-user RLS.
CREATE OR REPLACE VIEW library_star_summary WITH (security_barrier = true) AS
SELECT case_id,
       count(*)::integer AS star_count,
       array_agg(actor_id ORDER BY id DESC)::text[] AS star_user_ids
FROM (
  SELECT DISTINCT ON (case_id, (actor).user_id)
         id, case_id, (actor).user_id AS actor_id, active
  FROM library_star_event
  ORDER BY case_id, (actor).user_id, id DESC
) latest
WHERE active
GROUP BY case_id;

COMMIT;
