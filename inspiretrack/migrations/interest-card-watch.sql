BEGIN;

CREATE TABLE IF NOT EXISTS interest_card_watch (
  id text PRIMARY KEY,
  input_kind text NOT NULL DEFAULT 'app',
  status text NOT NULL DEFAULT 'pending',
  note text NOT NULL DEFAULT '',
  added_by user_profile NOT NULL,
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

ALTER TABLE interest_card_watch ENABLE ROW LEVEL SECURITY;

CREATE POLICY service_role_bypass_policy ON interest_card_watch
  TO service_role USING (true);

CREATE POLICY read_watches ON interest_card_watch
  FOR SELECT TO anon, authenticated USING (true);

CREATE POLICY append_own_watches ON interest_card_watch
  FOR INSERT TO authenticated WITH CHECK (
    (added_by).user_id = nullif(current_setting('app.user_id', true), '')
    AND 'case_marker' = ANY(string_to_array(current_setting('app.role_ids', true), ','))
  );

CREATE POLICY block_client_update ON interest_card_watch
  FOR UPDATE TO authenticated USING (false);

COMMENT ON TABLE interest_card_watch IS '标星用户提交的待纳入追踪的兴趣卡 ID。';

COMMIT;
