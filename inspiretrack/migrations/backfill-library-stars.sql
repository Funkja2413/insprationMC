BEGIN;

-- Serialize this import with live star writes so a new withdrawal keeps precedence.
-- Ordinary SELECT queries can continue while the short import runs.
LOCK TABLE library_star_event IN SHARE ROW EXCLUSIVE MODE;

INSERT INTO library_star_event (
  case_id,
  actor,
  active,
  request_id,
  _created_at,
  _created_by,
  _updated_at,
  _updated_by
)
SELECT legacy.case_id,
       original.actor,
       true,
       md5('library-stars-backfill-v1:' || jsonb_build_array(legacy.case_id, legacy.actor_id)::text)::uuid,
       original._created_at,
       original._created_by,
       original._updated_at,
       original._updated_by
FROM (
  SELECT case_id,
         actor_id,
         max(id) FILTER (WHERE active) AS last_active_id
  FROM (
    SELECT DISTINCT ON (case_id, (actor).user_id, kind)
           id, case_id, (actor).user_id AS actor_id, active
    FROM library_mark_event
    WHERE kind IN ('recreate', 'remix')
      AND nullif((actor).user_id, '') IS NOT NULL
    ORDER BY case_id, (actor).user_id, kind, id DESC
  ) latest_marks
  GROUP BY case_id, actor_id
  HAVING bool_or(active)
) legacy
JOIN library_mark_event original ON original.id = legacy.last_active_id
WHERE NOT EXISTS (
  SELECT 1
  FROM library_star_event current_star
  WHERE current_star.case_id = legacy.case_id
    AND (current_star.actor).user_id = legacy.actor_id
)
ORDER BY legacy.last_active_id ASC
ON CONFLICT DO NOTHING;

COMMIT;
