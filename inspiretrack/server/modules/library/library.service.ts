import { BadRequestException, ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { DRIZZLE_DATABASE, type PostgresJsDatabase } from '@lark-apaas/fullstack-nestjs-core';
import { and, asc, desc, eq, or, sql } from 'drizzle-orm';
import { interestCardMetrics, interestCardWatch, libraryCase, libraryStarEvent, libraryStarSummary, libraryUserFolders } from '@server/database/schema';
import {
  isInterestCardId,
  isLibraryCollection,
  type AddInterestCardTrackingResponse,
  type InterestCardMetric,
  type LibraryCase,
  type LibraryCollection,
  type LibraryFolder,
  type LibraryTrackingResponse,
  type SetLibraryStarRequest,
} from '@shared/api.interface';

const starSummary = libraryStarSummary.existing();
const DASHBOARD_URL = 'https://interest-card-ops-dashboard.gf-preview.bytedance.net/';
const metricFields = {
  cardAppId: interestCardMetrics.cardAppId,
  name: interestCardMetrics.name,
  appId: interestCardMetrics.appId,
  snapshotDate: interestCardMetrics.snapshotDate,
  hasData: interestCardMetrics.hasData,
  showUvTotal: interestCardMetrics.showUvTotal,
  showDays: interestCardMetrics.showDays,
  ctr: interestCardMetrics.ctr,
  interact: interestCardMetrics.interact,
  skip: interestCardMetrics.skip,
  dislike: interestCardMetrics.dislike,
  stay: interestCardMetrics.stay,
  showUvDelta: interestCardMetrics.showUvDelta,
  ctrDelta: interestCardMetrics.ctrDelta,
  interactDelta: interestCardMetrics.interactDelta,
  dashboardUrl: interestCardMetrics.dashboardUrl,
};

function nullableNumber(value: number | null | undefined): number | null {
  return value === null || value === undefined ? null : Number(value);
}

function toMetric(row: {
  cardAppId: string;
  name: string;
  appId: string;
  snapshotDate: string;
  hasData: boolean;
  showUvTotal: number | null;
  showDays: number | null;
  ctr: number | null;
  interact: number | null;
  skip: number | null;
  dislike: number | null;
  stay: number | null;
  showUvDelta: number | null;
  ctrDelta: number | null;
  interactDelta: number | null;
  dashboardUrl: string;
}, status: InterestCardMetric['status'] = 'ready'): InterestCardMetric {
  return {
    ...row,
    showUvTotal: Number(row.showUvTotal ?? 0),
    showDays: Number(row.showDays ?? 0),
    ctr: nullableNumber(row.ctr),
    interact: nullableNumber(row.interact),
    skip: nullableNumber(row.skip),
    dislike: nullableNumber(row.dislike),
    stay: nullableNumber(row.stay),
    showUvDelta: nullableNumber(row.showUvDelta),
    ctrDelta: nullableNumber(row.ctrDelta),
    interactDelta: nullableNumber(row.interactDelta),
    status,
  };
}

function pendingMetric(id: string, dashboardUrl: string): InterestCardMetric {
  const isCard = id.endsWith('22');
  return {
    cardAppId: isCard ? id : '',
    name: '待解析',
    appId: isCard ? '' : id,
    snapshotDate: '',
    hasData: false,
    showUvTotal: 0,
    showDays: 0,
    ctr: null,
    interact: null,
    skip: null,
    dislike: null,
    stay: null,
    showUvDelta: null,
    ctrDelta: null,
    interactDelta: null,
    dashboardUrl,
    status: 'pending',
  };
}
const publicFields = {
  id: libraryCase.id,
  collection: libraryCase.collection,
  titleZh: libraryCase.titleZh,
  creator: libraryCase.creator,
  tools: libraryCase.tools,
  category: libraryCase.category,
  technology: libraryCase.technology,
  categoryLabel: sql<string>`coalesce(${libraryCase.categoryLabel}, '')`,
  technologyLabel: sql<string>`coalesce(${libraryCase.technologyLabel}, '')`,
  region: libraryCase.region,
  format: libraryCase.format,
  date: libraryCase.date,
  whyZh: libraryCase.whyZh,
  styleZh: libraryCase.styleZh,
  liveUrl: libraryCase.liveUrl,
  sourceUrl: libraryCase.sourceUrl,
  image: libraryCase.image,
  mobile: libraryCase.mobile,
  tags: libraryCase.tags,
  demoUrl: libraryCase.demoUrl,
  demoType: libraryCase.demoType,
  demoLabel: libraryCase.demoLabel,
  additionalLiveUrls: libraryCase.additionalLiveUrls,
  availabilityZh: libraryCase.availabilityZh,
  createdAt: libraryCase.createdAt,
};

@Injectable()
export class LibraryService {
  constructor(@Inject(DRIZZLE_DATABASE) private readonly db: PostgresJsDatabase) {}

  async listCases(actor?: string, caseId?: string, collection?: LibraryCollection): Promise<LibraryCase[]> {
    const myEvents = actor ? await this.db.select({
      caseId: libraryStarEvent.caseId, active: libraryStarEvent.active, createdAt: libraryStarEvent.createdAt,
    }).from(libraryStarEvent).where(and(
      sql`(${libraryStarEvent.actor}).user_id = ${actor}`,
      caseId === undefined ? undefined : eq(libraryStarEvent.caseId, caseId),
    )).orderBy(desc(libraryStarEvent.id)) : [];
    const myStars = new Map<string, string | null>();
    for (const event of myEvents) {
      if (!myStars.has(event.caseId)) {
        myStars.set(event.caseId, event.active ? event.createdAt.toISOString() : null);
      }
    }
    const rows = await this.db.select({
      project: publicFields,
      starCount: starSummary.starCount,
      starUserIds: starSummary.starUserIds,
      latestStarredAt: starSummary.latestStarredAt,
    }).from(libraryCase)
      .leftJoin(starSummary, eq(starSummary.caseId, libraryCase.id))
      .where(and(caseId === undefined ? undefined : eq(libraryCase.id, caseId),
        collection === undefined ? undefined : eq(libraryCase.collection, collection)))
      .orderBy(desc(libraryCase.createdAt), asc(libraryCase.id));
    return rows.map(row => {
      const collection = row.project.collection ?? 'interest';
      const starUserIds = row.starUserIds ?? [];
      return {
        ...row.project,
        createdAt: row.project.createdAt?.toISOString() ?? null,
        myStarredAt: myStars.get(row.project.id) ?? null,
        collection: isLibraryCollection(collection) ? collection : 'interest',
        starCount: row.starCount ?? 0,
        latestStarredAt: row.latestStarredAt?.toISOString() ?? null,
        starUserIds,
        starredByMe: actor !== undefined && starUserIds.includes(actor),
      };
    });
  }

  async listTracking(): Promise<LibraryTrackingResponse> {
    const rows = await this.db.select(metricFields).from(interestCardMetrics)
      .orderBy(desc(interestCardMetrics.showUvTotal), asc(interestCardMetrics.name));
    const ready = rows.map((row) => toMetric(row));
    const known = new Set(ready.flatMap((item) => [item.cardAppId, item.appId].filter(Boolean)));
    const dashboardUrl = ready.find((item) => item.dashboardUrl)?.dashboardUrl || DASHBOARD_URL;
    const watches = await this.db.select({ id: interestCardWatch.id }).from(interestCardWatch)
      .where(eq(interestCardWatch.status, 'pending'));
    const pending = watches
      .map((row) => row.id.trim().toLowerCase())
      .filter((id) => id && !known.has(id))
      .map((id) => pendingMetric(id, dashboardUrl));
    const metrics = [...pending, ...ready];
    return {
      snapshotDate: ready.find((item) => item.snapshotDate)?.snapshotDate ?? null,
      dashboardUrl,
      total: metrics.length,
      withData: ready.filter((item) => item.hasData).length,
      pending: pending.length,
      metrics,
    };
  }

  async addTracking(actor: string, rawId: string, actorName = ''): Promise<AddInterestCardTrackingResponse> {
    const id = rawId.trim().toLowerCase();
    if (!isInterestCardId(id)) throw new BadRequestException('请输入 tt 开头、以 01 或 22 结尾的兴趣卡 ID');
    const [found] = await this.db.select(metricFields).from(interestCardMetrics).where(or(
      eq(interestCardMetrics.cardAppId, id),
      eq(interestCardMetrics.appId, id),
    )).limit(1);
    if (found) return { alreadyTracked: true, metric: toMetric(found) };

    const [existing] = await this.db.select({ id: interestCardWatch.id }).from(interestCardWatch)
      .where(eq(interestCardWatch.id, id)).limit(1);
    if (!existing) {
      const note = actorName.trim() ? `added_by_name=${actorName.trim()}` : '';
      await this.db.insert(interestCardWatch).values({
        id,
        inputKind: id.endsWith('22') ? 'card' : 'app',
        status: 'pending',
        note,
        addedBy: actor,
      }).onConflictDoNothing();
    }
    const [sample] = await this.db.select({ dashboardUrl: interestCardMetrics.dashboardUrl }).from(interestCardMetrics).limit(1);
    return {
      alreadyTracked: Boolean(existing),
      metric: pendingMetric(id, sample?.dashboardUrl || DASHBOARD_URL),
    };
  }

  async listFolders(actor: string, collection: LibraryCollection): Promise<LibraryFolder[]> {
    const [row] = await this.db.select({ folders: libraryUserFolders.folders }).from(libraryUserFolders)
      .where(and(eq(libraryUserFolders.id, `${actor}:${collection}`),
        sql`(${libraryUserFolders.owner}).user_id = ${actor}`)).limit(1);
    if (!row || !Array.isArray(row.folders)) return [];
    return row.folders.filter((folder: unknown): folder is LibraryFolder => {
      if (!folder || typeof folder !== 'object') return false;
      const value = folder as Record<string, unknown>;
      return typeof value.id === 'string' && typeof value.name === 'string'
        && Array.isArray(value.caseIds) && value.caseIds.every((id: unknown) => typeof id === 'string');
    });
  }

  async saveFolders(actor: string, collection: LibraryCollection, folders: LibraryFolder[]): Promise<LibraryFolder[]> {
    const id = `${actor}:${collection}`;
    await this.db.insert(libraryUserFolders).values({ id, owner: actor, collection, folders })
      .onConflictDoUpdate({ target: libraryUserFolders.id, set: { folders, updatedAt: new Date() },
        setWhere: sql`(${libraryUserFolders.owner}).user_id = ${actor}` });
    return this.listFolders(actor, collection);
  }

  async setStar(actor: string, input: SetLibraryStarRequest): Promise<LibraryCase> {
    const [target] = await this.db.select({ id: libraryCase.id }).from(libraryCase)
      .where(eq(libraryCase.id, input.caseId)).limit(1);
    if (!target) throw new NotFoundException('案例不存在');

    // One immutable event is both the audit record and the source of the current star.
    const [inserted] = await this.db.insert(libraryStarEvent)
      .values({ caseId: input.caseId, actor, active: input.active, requestId: input.requestId })
      .onConflictDoNothing().returning({ requestId: libraryStarEvent.requestId });
    if (!inserted) {
      const [original] = await this.db.select({
        caseId: libraryStarEvent.caseId, active: libraryStarEvent.active,
      }).from(libraryStarEvent).where(and(
        sql`(${libraryStarEvent.actor}).user_id = ${actor}`,
        eq(libraryStarEvent.requestId, input.requestId),
      )).limit(1);
      if (!original || original.caseId !== input.caseId || original.active !== input.active) {
        throw new ConflictException('同一请求编号已经用于其他标星操作');
      }
    }
    const [current] = await this.listCases(actor, input.caseId);
    if (!current) throw new NotFoundException('案例不存在');
    return current;
  }
}
