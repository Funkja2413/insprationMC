/* eslint-disable */
/** auto generated, do not edit */
import { sql } from 'drizzle-orm';
import { bigint, boolean, doublePrecision, foreignKey, index, integer, jsonb, pgSequence, pgTable, pgView, text, uniqueIndex, uuid, varchar, customType } from "drizzle-orm/pg-core"

export const customTimestamptz = customType<{
  data: Date;
  driverData: string;
  config: { precision?: number };
}>({
  dataType(config) {
    const precision = typeof config?.precision !== 'undefined'
      ? ` (${config.precision})`
      : '';
    return `timestamptz${precision}`;
  },
  toDriver(value: Date | string | number) {
    if (value == null) return value as any;
    if (typeof value === 'number') return new Date(value).toISOString();
    if (typeof value === 'string') return value;
    if (value instanceof Date) return value.toISOString();
    throw new Error('Invalid timestamp value');
  },
  fromDriver(value: string | Date): Date {
    if (value instanceof Date) return value;
    return new Date(value);
  },
});

export const userProfile = customType<{
  data: string;
  driverData: string;
}>({
  dataType() {
    return 'user_profile';
  },
  toDriver(value: string) {
    return sql`ROW(${value})::user_profile`;
  },
  fromDriver(value: string) {
    const [userId] = value.slice(1, -1).split(',');
    return userId.trim();
  },
});

export type FileAttachment = {
  bucket_id: string;
  file_path: string;
};

export const fileAttachment = customType<{
  data: FileAttachment;
  driverData: string;
}>({
  dataType() {
    return 'file_attachment';
  },
  toDriver(value: FileAttachment) {
    return sql`ROW(${value.bucket_id},${value.file_path})::file_attachment`;
  },
  fromDriver(value: string): FileAttachment {
    const [bucketId, filePath] = value.slice(1, -1).split(',');
    return { bucket_id: bucketId.trim(), file_path: filePath.trim() };
  },
});

export function escapeLiteral(str: string): string {
  return "'" + str.replace(/'/g, "''") + "'";
}

export const userProfileArray = customType<{
  data: string[];
  driverData: string;
}>({
  dataType() {
    return 'user_profile[]';
  },
  toDriver(value: string[]) {
    if (!value || value.length === 0) {
      return sql`'{}'::user_profile[]`;
    }
    const elements = value.map(id => `ROW(${escapeLiteral(id)})::user_profile`).join(',');
    return sql.raw(`ARRAY[${elements}]::user_profile[]`);
  },
  fromDriver(value: string): string[] {
    if (!value || value === '{}') return [];
    const inner = value.slice(1, -1);
    const matches = inner.match(/\([^)]*\)/g) || [];
    return matches.map(m => m.slice(1, -1).split(',')[0].trim());
  },
});

export const fileAttachmentArray = customType<{
  data: FileAttachment[];
  driverData: string;
}>({
  dataType() {
    return 'file_attachment[]';
  },
  toDriver(value: FileAttachment[]) {
    if (!value || value.length === 0) {
      return sql`'{}'::file_attachment[]`;
    }
    const elements = value.map(f =>
      `ROW(${escapeLiteral(f.bucket_id)},${escapeLiteral(f.file_path)})::file_attachment`
    ).join(',');
    return sql.raw(`ARRAY[${elements}]::file_attachment[]`);
  },
  fromDriver(value: string): FileAttachment[] {
    if (!value || value === '{}') return [];
    const inner = value.slice(1, -1);
    const matches = inner.match(/\([^)]*\)/g) || [];
    return matches.map(m => {
      const [bucketId, filePath] = m.slice(1, -1).split(',');
      return { bucket_id: bucketId.trim(), file_path: filePath.trim() };
    });
  },
});

export const libraryMarkEventIdSeq = pgSequence("library_mark_event_id_seq");

export const libraryStarEventIdSeq = pgSequence("library_star_event_id_seq");

export const interestCardWatch = pgTable("interest_card_watch", {
  id: text("id").primaryKey(),
  inputKind: text("input_kind").notNull().default('app'),
  status: text("status").notNull().default('pending'),
  note: text("note").notNull(),
  addedBy: userProfile("added_by").notNull(),
  // System field: Creation time (auto-filled, do not modify)
  createdAt: customTimestamptz("_created_at", { precision: 3 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Creator (auto-filled, do not modify)
  createdBy: userProfile("_created_by").default(sql`CASE
    WHEN (current_setting('app.user_id'::text, true) = ''::text) THEN NULL`),
  // System field: Update time (auto-filled, do not modify)
  updatedAt: customTimestamptz("_updated_at", { precision: 3 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Updater (auto-filled, do not modify)
  updatedBy: userProfile("_updated_by").default(sql`CASE
    WHEN (current_setting('app.user_id'::text, true) = ''::text) THEN NULL`),
});

export const interestCardMetrics = pgTable("interest_card_metrics", {
  cardAppId: text("card_app_id").primaryKey(),
  name: text("name").notNull(),
  appId: text("app_id").notNull(),
  snapshotDate: text("snapshot_date").notNull(),
  hasData: boolean("has_data").notNull().default(false),
  showUvTotal: bigint("show_uv_total", { mode: 'number' }).notNull().default(0),
  showDays: integer("show_days").notNull().default(0),
  ctr: doublePrecision("ctr"),
  interact: doublePrecision("interact"),
  skip: doublePrecision("skip"),
  dislike: doublePrecision("dislike"),
  stay: doublePrecision("stay"),
  showUvDelta: doublePrecision("show_uv_delta"),
  ctrDelta: doublePrecision("ctr_delta"),
  interactDelta: doublePrecision("interact_delta"),
  dashboardUrl: text("dashboard_url").notNull(),
  // System field: Creation time (auto-filled, do not modify)
  createdAt: customTimestamptz("_created_at", { precision: 3 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Creator (auto-filled, do not modify)
  createdBy: userProfile("_created_by").default(sql`CASE
    WHEN (current_setting('app.user_id'::text, true) = ''::text) THEN NULL`),
  // System field: Update time (auto-filled, do not modify)
  updatedAt: customTimestamptz("_updated_at", { precision: 3 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Updater (auto-filled, do not modify)
  updatedBy: userProfile("_updated_by").default(sql`CASE
    WHEN (current_setting('app.user_id'::text, true) = ''::text) THEN NULL`),
});

export const libraryUserFolders = pgTable("library_user_folders", {
  id: text("id").primaryKey(),
  owner: userProfile("owner").notNull(),
  collection: text("collection").notNull(),
  /**
   * @type {"type":"array","items":{"type":"object","properties":{"id":{"type":"string"},"name":{"type":"string"},"caseIds":{"type":"array","items":{"type":"string"}}}}}
   */
  folders: jsonb("folders").notNull().default('[]'),
  // System field: Creation time (auto-filled, do not modify)
  createdAt: customTimestamptz("_created_at", { precision: 3 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Creator (auto-filled, do not modify)
  createdBy: userProfile("_created_by").default(sql`CASE
    WHEN (NULLIF(current_setting('app.user_id'::text, true), ''::text) IS NULL) THEN NULL`),
  // System field: Update time (auto-filled, do not modify)
  updatedAt: customTimestamptz("_updated_at", { precision: 3 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Updater (auto-filled, do not modify)
  updatedBy: userProfile("_updated_by").default(sql`CASE
    WHEN (NULLIF(current_setting('app.user_id'::text, true), ''::text) IS NULL) THEN NULL`),
});

export const libraryStarEvent = pgTable("library_star_event", {
  id: bigint("id", { mode: 'number' }).primaryKey().default(sql`nextval('library_star_event_id_seq'::regclass)`),
  caseId: text("case_id").notNull(),
  actor: userProfile("actor").notNull(),
  active: boolean("active").notNull(),
  requestId: uuid("request_id").notNull(),
  // System field: Creation time (auto-filled, do not modify)
  createdAt: customTimestamptz("_created_at", { precision: 3 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Creator (auto-filled, do not modify)
  createdBy: userProfile("_created_by").default(sql`CASE
    WHEN (NULLIF(current_setting('app.user_id'::text, true), ''::text) IS NULL) THEN NULL`),
  // System field: Update time (auto-filled, do not modify)
  updatedAt: customTimestamptz("_updated_at", { precision: 3 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Updater (auto-filled, do not modify)
  updatedBy: userProfile("_updated_by").default(sql`CASE
    WHEN (NULLIF(current_setting('app.user_id'::text, true), ''::text) IS NULL) THEN NULL`),
}, (table) => [
  // Complex index: CREATE UNIQUE INDEX library_star_event_request_idx ON library_star_event USING btree (((actor).user_id), request_id),
  // Complex index: CREATE INDEX library_star_event_latest_idx ON library_star_event USING btree (case_id, ((actor).user_id), id DESC),
  foreignKey({
    columns: [table.caseId],
    foreignColumns: [libraryCase.id],
    name: "library_star_event_case_id_fkey",
  }),
]);

export const libraryMarkEvent = pgTable("library_mark_event", {
  id: bigint("id", { mode: 'number' }).primaryKey().default(sql`nextval('library_mark_event_id_seq'::regclass)`),
  caseId: text("case_id").notNull(),
  actor: userProfile("actor").notNull(),
  kind: varchar("kind", { length: 16 }).notNull(),
  active: boolean("active").notNull(),
  requestId: uuid("request_id").notNull(),
  // System field: Creation time (auto-filled, do not modify)
  createdAt: customTimestamptz("_created_at", { precision: 3 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Creator (auto-filled, do not modify)
  createdBy: userProfile("_created_by").default(sql`CASE
    WHEN (NULLIF(current_setting('app.user_id'::text, true), ''::text) IS NULL) THEN NULL`),
  // System field: Update time (auto-filled, do not modify)
  updatedAt: customTimestamptz("_updated_at", { precision: 3 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Updater (auto-filled, do not modify)
  updatedBy: userProfile("_updated_by").default(sql`CASE
    WHEN (NULLIF(current_setting('app.user_id'::text, true), ''::text) IS NULL) THEN NULL`),
}, (table) => [
  // Complex index: CREATE UNIQUE INDEX library_mark_event_request_idx ON library_mark_event USING btree (((actor).user_id), request_id),
  // Complex index: CREATE INDEX library_mark_event_latest_idx ON library_mark_event USING btree (case_id, ((actor).user_id), kind, id DESC),
  foreignKey({
    columns: [table.caseId],
    foreignColumns: [libraryCase.id],
    name: "library_mark_event_case_id_fkey",
  }),
]);

export const libraryCase = pgTable("library_case", {
  id: text("id").primaryKey(),
  titleZh: text("title_zh").notNull(),
  creator: text("creator").notNull(),
  tools: text("tools").notNull(),
  category: text("category").notNull().default('other'),
  technology: text("technology").notNull().default('other'),
  region: text("region").notNull(),
  format: text("format").notNull(),
  date: text("date").notNull().default('unknown'),
  whyZh: text("why_zh").notNull(),
  styleZh: text("style_zh").notNull(),
  liveUrl: text("live_url").notNull(),
  sourceUrl: text("source_url").notNull(),
  image: text("image").notNull(),
  mobile: text("mobile").notNull().default('no'),
  tags: text("tags").array().notNull().default([]),
  demoUrl: text("demo_url").notNull(),
  demoType: text("demo_type").notNull(),
  demoLabel: text("demo_label").notNull(),
  additionalLiveUrls: text("additional_live_urls").array().notNull().default([]),
  availabilityZh: text("availability_zh").notNull(),
  collection: text("collection").default('interest'),
  categoryLabel: text("category_label"),
  technologyLabel: text("technology_label"),
  // System field: Creation time (auto-filled, do not modify)
  createdAt: customTimestamptz("_created_at", { precision: 3 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Creator (auto-filled, do not modify)
  createdBy: userProfile("_created_by").default(sql`CASE
    WHEN (NULLIF(current_setting('app.user_id'::text, true), ''::text) IS NULL) THEN NULL`),
  // System field: Update time (auto-filled, do not modify)
  updatedAt: customTimestamptz("_updated_at", { precision: 3 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Updater (auto-filled, do not modify)
  updatedBy: userProfile("_updated_by").default(sql`CASE
    WHEN (NULLIF(current_setting('app.user_id'::text, true), ''::text) IS NULL) THEN NULL`),
});

export const libraryStarSummary = pgView("library_star_summary", {
  caseId: text("case_id"),
  starCount: integer("star_count"),
  starUserIds: text("star_user_ids").array(),
  latestStarredAt: customTimestamptz("latest_starred_at", { precision: 6 }),
});

export const libraryMarkCount = pgView("library_mark_count", {
  caseId: text("case_id"),
  recreate: integer("recreate"),
  remix: integer("remix"),
});

// table aliases
export const interestCardMetricsTable = interestCardMetrics;
export const interestCardWatchTable = interestCardWatch;
export const libraryCaseTable = libraryCase;
export const libraryMarkCountTable = libraryMarkCount;
export const libraryMarkEventTable = libraryMarkEvent;
export const libraryStarEventTable = libraryStarEvent;
export const libraryStarSummaryTable = libraryStarSummary;
export const libraryUserFoldersTable = libraryUserFolders;
