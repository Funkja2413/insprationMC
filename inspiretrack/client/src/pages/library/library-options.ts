import {
  isTechnology,
  TECHNOLOGY_LABELS,
  type LibraryCase,
  type LibraryCollection,
} from '@shared/api.interface';
import { getInterestCategory, getInterestSubtype, INTEREST_TAXONOMY } from '@shared/interest-taxonomy';

export interface LibraryFilterOption {
  value: string;
  label: string;
}

export interface LibraryFilterGroup {
  label?: string;
  disabled?: boolean;
  options: LibraryFilterOption[];
}

const MARKETING_CATEGORY_LABELS: Record<string, string> = {
  runner: '跑酷', platformer: '平台跳跃', fighting: '格斗', racing: '竞速',
  shooting: '射击', survival: '生存战斗', action: '动作闯关', driving: '驾驶探索',
  flying: '飞行避障', reaction: '反应挑战', catching: '接物收集', motion: '体感互动',
  pinball: '弹珠', brick_breaker: '打砖块', claw: '抓娃娃', snake: '贪吃蛇',
  match: '消除', merge: '合成', puzzle: '拼图解谜', memory: '翻牌记忆',
  hidden_object: '寻物找不同', observation: '观察辨认', maze: '迷宫', escape: '密室逃脱',
  logic: '逻辑解谜', quiz: '问答测验', simulation: '模拟经营', cooking: '烹饪',
  raising: '养成', dating: '恋爱模拟', narrative: '互动叙事', exploration: '探索冒险',
  rpg: 'RPG / 角色扮演', stealth: '潜行', treasure: '实景寻宝', card_collection: '集卡收集',
  creation: '创作装扮', ai_dialogue: 'AI 对话', rhythm: '音乐节奏', sports: '体育竞技',
  board_game: '桌游休闲', card_battle: '卡牌对战', deduction: '社交推理', multiplayer: '多人对战',
  cooperation: '合作冒险', collection: '小游戏合集', mechanism: '机关互动', other: '其他玩法',
};

const MARKETING_TECHNOLOGY_LABELS: Record<string, string> = {
  food: '食品饮料', dining: '餐饮', technology: '科技数码', fashion: '时尚美妆',
  retail: '零售电商', entertainment: '文娱体育', mobility: '汽车出行', home: '家居生活',
  health: '医疗健康', finance: '金融服务', public: '公益教育', other: '工业与其他',
};

const toOptions = (labels: Record<string, string>): LibraryFilterOption[] =>
  Object.entries(labels).map(([value, label]: [string, string]) => ({ value, label }));

export function getCategoryOptions(collection: LibraryCollection): LibraryFilterOption[] {
  if (collection === 'marketing') return toOptions(MARKETING_CATEGORY_LABELS);
  return Object.entries(INTEREST_TAXONOMY).map(([value, { label }]) => ({ value, label }));
}

export function getSecondaryGroups(collection: LibraryCollection, category: string): LibraryFilterGroup[] {
  if (collection === 'marketing') return [{ options: toOptions(MARKETING_TECHNOLOGY_LABELS) }];
  return Object.entries(INTEREST_TAXONOMY).map(([value, { label, subtypes }]) => ({
    label,
    disabled: category !== 'all' && category !== value,
    options: subtypes.map((subtype: string) => ({ value: subtype, label: subtype })),
  }));
}

export function getCategoryValue(item: LibraryCase): string {
  if (item.collection === 'marketing') {
    return Object.prototype.hasOwnProperty.call(MARKETING_CATEGORY_LABELS, item.category) ? item.category : 'other';
  }
  return getInterestCategory(item);
}

export function getSecondaryValue(item: LibraryCase): string {
  if (item.collection === 'marketing') {
    return Object.prototype.hasOwnProperty.call(MARKETING_TECHNOLOGY_LABELS, item.technology) ? item.technology : 'other';
  }
  return getInterestSubtype(item);
}

export function getCategoryLabel(item: LibraryCase): string {
  if (item.collection === 'marketing') {
    return item.categoryLabel || MARKETING_CATEGORY_LABELS[getCategoryValue(item)];
  }
  return INTEREST_TAXONOMY[getInterestCategory(item)].label;
}

export function getSecondaryLabel(item: LibraryCase): string {
  if (item.collection === 'marketing') {
    return item.technologyLabel || MARKETING_TECHNOLOGY_LABELS[getSecondaryValue(item)];
  }
  return getInterestSubtype(item);
}

export function getSearchLabels(item: LibraryCase): string[] {
  if (item.collection === 'interest') {
    const technologyLabel: string = isTechnology(item.technology) ? TECHNOLOGY_LABELS[item.technology] : '';
    return [getCategoryLabel(item), getSecondaryLabel(item), technologyLabel];
  }
  return [getCategoryLabel(item), getSecondaryLabel(item),
    MARKETING_CATEGORY_LABELS[getCategoryValue(item)], MARKETING_TECHNOLOGY_LABELS[getSecondaryValue(item)]];
}
