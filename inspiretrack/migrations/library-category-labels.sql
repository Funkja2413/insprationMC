BEGIN;

ALTER TABLE library_case
  ADD COLUMN IF NOT EXISTS category_label text DEFAULT '',
  ADD COLUMN IF NOT EXISTS technology_label text DEFAULT '';

COMMENT ON COLUMN library_case.category_label IS '卡片展示的细分类名称，可与项目筛选分组不同。';
COMMENT ON COLUMN library_case.technology_label IS '卡片展示的细分行业或技术名称，可与筛选分组不同。';

COMMIT;
