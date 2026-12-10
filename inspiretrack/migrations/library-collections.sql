BEGIN;

ALTER TABLE library_case
  ADD COLUMN IF NOT EXISTS collection text DEFAULT 'interest';

COMMENT ON COLUMN library_case.collection IS '所属灵感库：interest 为兴趣库，marketing 为营销库。';

COMMIT;
