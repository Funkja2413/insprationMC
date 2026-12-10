BEGIN;

-- Reuse the current active stars so a withdrawal never counts as an addition.
CREATE OR REPLACE VIEW library_star_summary WITH (security_barrier = true) AS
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
