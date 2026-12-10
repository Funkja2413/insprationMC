export const LIBRARY_COLLECTIONS = ['interest', 'marketing'] as const;
export type LibraryCollection = (typeof LIBRARY_COLLECTIONS)[number];
export const LIBRARY_COLLECTION_LABELS: Record<LibraryCollection, string> = {
  interest: '兴趣卡',
  marketing: '互动营销',
};
export const isLibraryCollection = (value: string): value is LibraryCollection =>
  (LIBRARY_COLLECTIONS as readonly string[]).includes(value);

export interface LibrarySession {
  loggedIn: boolean;
  canStar: boolean;
  user: { userId: string; name: string } | null;
}

export interface LibraryCase {
  id: string;
  collection: LibraryCollection;
  titleZh: string;
  creator: string;
  tools: string;
  category: string;
  technology: string;
  categoryLabel?: string;
  technologyLabel?: string;
  region: string;
  format: string;
  date: string;
  whyZh: string;
  styleZh: string;
  liveUrl: string;
  sourceUrl: string;
  image: string;
  mobile: string;
  tags: string[];
  demoUrl: string;
  demoType: string;
  demoLabel: string;
  additionalLiveUrls: string[];
  availabilityZh: string;
  starCount: number;
  createdAt: string | null;
  myStarredAt: string | null;
  latestStarredAt: string | null;
  starredByMe: boolean;
  starUserIds: string[];
}

export interface LibraryFolder {
  id: string;
  name: string;
  caseIds: string[];
}

export interface LibraryFoldersResponse {
  folders: LibraryFolder[];
}

export interface SaveLibraryFoldersRequest {
  collection: LibraryCollection;
  folders: LibraryFolder[];
}

export interface LibraryCasesResponse {
  cases: LibraryCase[];
}

export interface SetLibraryStarRequest {
  caseId: string;
  active: boolean;
  requestId: string;
}

export interface SetLibraryStarResponse {
  case: LibraryCase;
}

export const INTEREST_CARD_ID_PATTERN = /^tt[0-9a-f]{16}(01|22)$/i;

export function isInterestCardId(value: string): boolean {
  return INTEREST_CARD_ID_PATTERN.test(value.trim());
}

export interface InterestCardMetric {
  cardAppId: string;
  name: string;
  appId: string;
  snapshotDate: string;
  hasData: boolean;
  showUvTotal: number;
  showDays: number;
  ctr: number | null;
  interact: number | null;
  skip: number | null;
  dislike: number | null;
  stay: number | null;
  showUvDelta: number | null;
  ctrDelta: number | null;
  interactDelta: number | null;
  dashboardUrl: string;
  status: 'ready' | 'pending';
}

export interface LibraryTrackingResponse {
  snapshotDate: string | null;
  dashboardUrl: string | null;
  total: number;
  withData: number;
  pending: number;
  metrics: InterestCardMetric[];
}

export interface AddInterestCardTrackingRequest {
  cardId: string;
}

export interface AddInterestCardTrackingResponse {
  alreadyTracked: boolean;
  metric: InterestCardMetric;
}

export const MARKER_ROLE = 'case_marker';
export const PROJECT_CATEGORIES = ['website', 'app', 'tool', 'game', 'visualization', 'creative', 'other'] as const;
export type ProjectCategory = (typeof PROJECT_CATEGORIES)[number];
export const CATEGORY_LABELS: Record<ProjectCategory, string> = {
  website: '网站', app: '应用', tool: '工具', game: '游戏',
  visualization: '可视化', creative: '创意编程', other: '其他项目',
};
export const isProjectCategory = (value: string): value is ProjectCategory =>
  (PROJECT_CATEGORIES as readonly string[]).includes(value);

export const TECHNOLOGIES = ['ai', 'frontend', '3d', 'data', 'automation', 'fullstack', 'other'] as const;
export type Technology = (typeof TECHNOLOGIES)[number];
export const TECHNOLOGY_LABELS: Record<Technology, string> = {
  ai: '人工智能', frontend: '前端开发', '3d': '3D 图形', data: '数据处理',
  automation: '自动化', fullstack: '全栈开发', other: '其他技术',
};
export const isTechnology = (value: string): value is Technology =>
  (TECHNOLOGIES as readonly string[]).includes(value);
