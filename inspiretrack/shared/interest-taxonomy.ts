import type { LibraryCase } from './api.interface';

// The first three groups follow the 兴趣卡精品项目 document.
export const INTEREST_TAXONOMY = {
  game: {
    label: '游戏',
    subtypes: [
      '射击战斗', '动作闯关', '格斗对战', '驾驶飞行', '冒险解谜', '角色扮演',
      '策略战术', '模拟经营', '体育竞技', '音乐节奏', '休闲益智', '其他游戏',
    ],
  },
  world: {
    label: '世界探索',
    subtypes: ['城市与地理', '自然与生态', '建筑与室内', '宇宙与星球', '奇幻与异世界', '展馆与知识空间', '其他探索'],
  },
  art: {
    label: '互动艺术',
    subtypes: ['图形与视觉', '声音与音乐', '身体与影像', '界面与动效', '空间与装置', '文字与叙事', '数据与系统艺术', '其他艺术'],
  },
  tool: {
    label: '创意工具',
    subtypes: ['产品与办公', '设计与开发', '媒体与编辑', '数据与模拟', '学习与查询', '其他工具'],
  },
} as const;

export type InterestCategory = keyof typeof INTEREST_TAXONOMY;

export function isInterestCategory(value: string): value is InterestCategory {
  return Object.prototype.hasOwnProperty.call(INTEREST_TAXONOMY, value);
}

export function isInterestSubtype(category: string, subtype: string): boolean {
  return isInterestCategory(category)
    && (INTEREST_TAXONOMY[category].subtypes as readonly string[]).includes(subtype);
}

export function getInterestCategory(item: Pick<LibraryCase, 'category'>): InterestCategory {
  if (isInterestCategory(item.category)) return item.category;
  if (item.category === 'website' || item.category === 'app') return 'tool';
  return 'art';
}

const FALLBACK_SUBTYPES: Record<InterestCategory, string> = {
  game: '其他游戏', world: '其他探索', art: '其他艺术', tool: '其他工具',
};

export function getInterestSubtype(item: Pick<LibraryCase, 'category' | 'categoryLabel'>): string {
  const category: InterestCategory = getInterestCategory(item);
  const subtype: string = item.categoryLabel?.trim() ?? '';
  return isInterestSubtype(category, subtype) ? subtype : FALLBACK_SUBTYPES[category];
}
