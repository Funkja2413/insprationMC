BEGIN;

CREATE TABLE IF NOT EXISTS interest_card_metrics (
  card_app_id text PRIMARY KEY,
  name text NOT NULL DEFAULT '',
  app_id text NOT NULL DEFAULT '',
  snapshot_date text NOT NULL DEFAULT '',
  has_data boolean NOT NULL DEFAULT false,
  show_uv_total bigint NOT NULL DEFAULT 0,
  show_days integer NOT NULL DEFAULT 0,
  ctr double precision,
  interact double precision,
  skip double precision,
  dislike double precision,
  stay double precision,
  show_uv_delta double precision,
  ctr_delta double precision,
  interact_delta double precision,
  dashboard_url text NOT NULL DEFAULT '',
  _created_at TIMESTAMP(3) WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
  _created_by user_profile DEFAULT (
    CASE
      WHEN current_setting('app.user_id', TRUE) = '' THEN NULL
      ELSE concat('(', current_setting('app.user_id', TRUE), ')')::user_profile
    END
  ),
  _updated_at TIMESTAMP(3) WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
  _updated_by user_profile DEFAULT (
    CASE
      WHEN current_setting('app.user_id', TRUE) = '' THEN NULL
      ELSE concat('(', current_setting('app.user_id', TRUE), ')')::user_profile
    END
  )
);

ALTER TABLE interest_card_metrics ENABLE ROW LEVEL SECURITY;
CREATE POLICY service_role_bypass_policy ON interest_card_metrics TO service_role USING (true);
CREATE POLICY "修改全部数据" ON interest_card_metrics AS PERMISSIVE FOR ALL TO authenticated USING (true);
CREATE POLICY "查看全部数据" ON interest_card_metrics AS PERMISSIVE FOR SELECT TO authenticated, anon USING (true);

COMMIT;
