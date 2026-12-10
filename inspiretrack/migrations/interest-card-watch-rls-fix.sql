BEGIN;

DROP POLICY IF EXISTS block_client_insert ON interest_card_watch;

CREATE POLICY append_own_watches ON interest_card_watch
  FOR INSERT TO authenticated WITH CHECK (
    (added_by).user_id = nullif(current_setting('app.user_id', true), '')
    AND 'case_marker' = ANY(string_to_array(current_setting('app.role_ids', true), ','))
  );

COMMIT;
