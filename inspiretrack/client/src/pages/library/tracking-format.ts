import type { InterestCardMetric } from '@shared/api.interface';

export function formatInt(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  return Math.round(value).toLocaleString('zh-CN');
}

export function formatPct(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  return `${(value * 100).toFixed(2)}%`;
}

export function formatSeconds(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  return `${value.toFixed(1)}s`;
}

export function formatDelta(value: number | null | undefined, kind: 'int' | 'pct' | 'sec' = 'int'): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  const sign = value > 0 ? '+' : '';
  if (kind === 'pct') return `${sign}${(value * 100).toFixed(2)}pp`;
  if (kind === 'sec') return `${sign}${value.toFixed(1)}s`;
  return `${sign}${Math.round(value).toLocaleString('zh-CN')}`;
}

export function deltaClass(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value) || value === 0) return '';
  return value > 0 ? 'is-up' : 'is-down';
}

export function getMetricId(item: InterestCardMetric): string {
  return item.cardAppId || item.appId;
}
