BEGIN;

CREATE TABLE library_case (
  id text PRIMARY KEY,
  collection text DEFAULT 'interest',
  title_zh text NOT NULL,
  creator text NOT NULL DEFAULT '',
  tools text NOT NULL DEFAULT '',
  category text NOT NULL DEFAULT 'other',
  technology text NOT NULL DEFAULT 'other',
  category_label text DEFAULT '',
  technology_label text DEFAULT '',
  region text NOT NULL DEFAULT '',
  format text NOT NULL DEFAULT '',
  date text NOT NULL DEFAULT 'unknown',
  why_zh text NOT NULL DEFAULT '',
  style_zh text NOT NULL DEFAULT '',
  live_url text NOT NULL DEFAULT '',
  source_url text NOT NULL DEFAULT '',
  image text NOT NULL DEFAULT '',
  mobile text NOT NULL DEFAULT 'no',
  tags text[] NOT NULL DEFAULT ARRAY[]::text[],
  demo_url text NOT NULL DEFAULT '',
  demo_type text NOT NULL DEFAULT '',
  demo_label text NOT NULL DEFAULT '',
  additional_live_urls text[] NOT NULL DEFAULT ARRAY[]::text[],
  availability_zh text NOT NULL DEFAULT '',
  _created_at timestamptz(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  _created_by user_profile DEFAULT CASE WHEN nullif(current_setting('app.user_id', true), '') IS NULL
    THEN NULL ELSE ROW(current_setting('app.user_id', true))::user_profile END,
  _updated_at timestamptz(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  _updated_by user_profile DEFAULT CASE WHEN nullif(current_setting('app.user_id', true), '') IS NULL
    THEN NULL ELSE ROW(current_setting('app.user_id', true))::user_profile END
);

COMMENT ON COLUMN library_case.category_label IS '卡片展示的细分类名称，可与项目筛选分组不同。';
COMMENT ON COLUMN library_case.technology_label IS '卡片展示的细分行业或技术名称，可与筛选分组不同。';
COMMENT ON COLUMN library_case.collection IS '所属灵感库：interest 为兴趣库，marketing 为营销库。';

CREATE TABLE library_mark_event (
  id bigserial PRIMARY KEY,
  case_id text NOT NULL REFERENCES library_case(id),
  actor user_profile NOT NULL,
  kind varchar(16) NOT NULL CHECK (kind IN ('recreate', 'remix')),
  active boolean NOT NULL,
  request_id uuid NOT NULL,
  _created_at timestamptz(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  _created_by user_profile DEFAULT CASE WHEN nullif(current_setting('app.user_id', true), '') IS NULL
    THEN NULL ELSE ROW(current_setting('app.user_id', true))::user_profile END,
  _updated_at timestamptz(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  _updated_by user_profile DEFAULT CASE WHEN nullif(current_setting('app.user_id', true), '') IS NULL
    THEN NULL ELSE ROW(current_setting('app.user_id', true))::user_profile END
);

CREATE UNIQUE INDEX library_mark_event_request_idx
  ON library_mark_event (((actor).user_id), request_id);
CREATE INDEX library_mark_event_latest_idx
  ON library_mark_event (case_id, ((actor).user_id), kind, id DESC);

ALTER TABLE library_case ENABLE ROW LEVEL SECURITY;
CREATE POLICY service_role_bypass_policy ON library_case TO service_role USING (true);
CREATE POLICY read_cases ON library_case FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY block_client_insert ON library_case FOR INSERT TO authenticated WITH CHECK (false);
CREATE POLICY block_client_update ON library_case FOR UPDATE TO authenticated USING (false);

ALTER TABLE library_mark_event ENABLE ROW LEVEL SECURITY;
CREATE POLICY service_role_bypass_policy ON library_mark_event TO service_role USING (true);
CREATE POLICY read_own_events ON library_mark_event FOR SELECT TO authenticated
  USING ((actor).user_id = nullif(current_setting('app.user_id', true), ''));
CREATE POLICY append_own_marks ON library_mark_event FOR INSERT TO authenticated WITH CHECK (
  (actor).user_id = nullif(current_setting('app.user_id', true), '')
  AND 'case_marker' = ANY(string_to_array(current_setting('app.role_ids', true), ','))
);
CREATE POLICY block_client_update ON library_mark_event FOR UPDATE TO authenticated USING (false);

-- The owner-run view exposes totals only. Individual accounts and event history stay private.
CREATE VIEW library_mark_count WITH (security_barrier = true) AS
SELECT case_id,
       count(*) FILTER (WHERE active AND kind = 'recreate')::integer AS recreate,
       count(*) FILTER (WHERE active AND kind = 'remix')::integer AS remix
FROM (
  SELECT DISTINCT ON (case_id, (actor).user_id, kind) case_id, kind, active
  FROM library_mark_event
  ORDER BY case_id, (actor).user_id, kind, id DESC
) latest
GROUP BY case_id;

CREATE TABLE library_star_event (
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

CREATE UNIQUE INDEX library_star_event_request_idx
  ON library_star_event (((actor).user_id), request_id);
CREATE INDEX library_star_event_latest_idx
  ON library_star_event (case_id, ((actor).user_id), id DESC);

ALTER TABLE library_star_event ENABLE ROW LEVEL SECURITY;

CREATE POLICY service_role_bypass_policy ON library_star_event
  TO service_role USING (true);

CREATE POLICY read_own_events ON library_star_event FOR SELECT TO authenticated
  USING ((actor).user_id = nullif(current_setting('app.user_id', true), ''));

CREATE POLICY append_own_stars ON library_star_event FOR INSERT TO authenticated WITH CHECK (
  (actor).user_id = nullif(current_setting('app.user_id', true), '')
  AND 'case_marker' = ANY(string_to_array(current_setting('app.role_ids', true), ','))
);

CREATE POLICY block_client_update ON library_star_event FOR UPDATE TO authenticated USING (false);

CREATE POLICY block_client_delete ON library_star_event FOR DELETE TO authenticated USING (false);

-- Browsers may see the current star total and the IDs used by UserDisplay.
-- Individual events and audit metadata remain subject to the table's own-user RLS.
CREATE VIEW library_star_summary WITH (security_barrier = true) AS
SELECT case_id,
       count(*)::integer AS star_count,
       array_agg(actor_id ORDER BY id DESC)::text[] AS star_user_ids,
       max(_created_at) AS latest_starred_at
FROM (
  SELECT DISTINCT ON (case_id, (actor).user_id)
         id, case_id, (actor).user_id AS actor_id, active, _created_at
  FROM library_star_event
  ORDER BY case_id, (actor).user_id, id DESC
) latest
WHERE active
GROUP BY case_id;

COMMIT;
