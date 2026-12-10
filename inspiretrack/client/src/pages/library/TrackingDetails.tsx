import React, { useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import { Button } from '@client/src/components/ui/button';
import { Input } from '@client/src/components/ui/input';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@client/src/components/ui/select';
import type { InterestCardMetric } from '@shared/api.interface';
import { deltaClass, formatDelta, formatInt, formatPct, formatSeconds, getMetricId } from './tracking-format';

interface TrackingDetailsProps {
  metrics: InterestCardMetric[];
  selection: { id: string; name: string } | null;
  onClearSelection: () => void;
}

function matchStatus(item: InterestCardMetric, status: string): boolean {
  if (status === 'all') return true;
  if (item.status === 'pending') return status === 'pending';
  return status === (item.hasData ? 'ready' : 'no-data');
}

function exposureLabel(item: InterestCardMetric): string {
  if (item.status === 'pending') return '待刷新';
  return item.hasData ? formatInt(item.showUvTotal) : '无数据';
}

const TrackingDetails: React.FC<TrackingDetailsProps> = ({ metrics, selection, onClearSelection }) => {
  const [search, setSearch] = useState<string>('');
  const [status, setStatus] = useState<string>('all');
  const searchRef: React.RefObject<HTMLInputElement | null> = useRef<HTMLInputElement>(null);
  const headingRef: React.RefObject<HTMLHeadingElement | null> = useRef<HTMLHeadingElement>(null);
  const keyword: string = search.trim().toLocaleLowerCase();
  const visible: InterestCardMetric[] = metrics.filter((item: InterestCardMetric) => {
    if (selection) return getMetricId(item) === selection.id;
    if (!matchStatus(item, status)) return false;
    return [item.name, item.cardAppId, item.appId].some(
      (value: string) => value.toLocaleLowerCase().includes(keyword),
    );
  });

  function resetFilters(): void {
    if (selection) {
      onClearSelection();
      headingRef.current?.focus();
      return;
    }
    setSearch('');
    setStatus('all');
    searchRef.current?.focus();
  }

  return (
    <section className="tracking-detail-panel" id="tracking-details" aria-labelledby="tracking-details-title">
      <header className="tracking-section-heading tracking-detail-tools">
        <div>
          <h3 id="tracking-details-title" ref={headingRef} tabIndex={-1}>追踪明细</h3>
          <p className="tracking-detail-count" role="status">显示 {visible.length} / {metrics.length} 张</p>
        </div>
        {selection ? (
          <div className="tracking-selection">
            <span>{selection.name}</span>
            <Button variant="ghost" size="sm" onClick={resetFilters}>
              <X aria-hidden="true" />清除选择
            </Button>
          </div>
        ) : (
          <div className="tracking-detail-filters">
            <label className="tracking-search">
              <Search aria-hidden="true" />
              <Input
                ref={searchRef}
                type="search"
                aria-label="搜索卡片名称或 ID"
                placeholder="搜索卡片名称或 ID"
                value={search}
                onChange={(event: React.ChangeEvent<HTMLInputElement>) => setSearch(event.target.value)}
              />
            </label>
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger className="tracking-status-select" aria-label="数据状态">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">全部状态</SelectItem>
                <SelectItem value="ready">有数据</SelectItem>
                <SelectItem value="pending">待刷新</SelectItem>
                <SelectItem value="no-data">无数据</SelectItem>
              </SelectContent>
            </Select>
          </div>
        )}
      </header>

      {visible.length ? (
        <div className="tracking-table-wrap" tabIndex={0} role="region" aria-label="兴趣卡追踪明细表">
          <table className="tracking-table">
            <thead>
              <tr>
                <th scope="col">名称</th>
                <th scope="col">总曝光 UV</th>
                <th scope="col">Δ总曝光</th>
                <th scope="col">点击率</th>
                <th scope="col">ΔCTR</th>
                <th scope="col">有互动人均时长</th>
                <th scope="col">Δ时长</th>
                <th scope="col">跳过率</th>
                <th scope="col">天数</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((item: InterestCardMetric) => (
                <tr key={getMetricId(item)} className={item.hasData ? undefined : 'is-empty'}>
                  <td>
                    <div className="tracking-name">{item.status === 'pending' ? '待解析' : item.name}</div>
                    <div className="tracking-id">{getMetricId(item)}</div>
                  </td>
                  <td>{exposureLabel(item)}</td>
                  <td className={deltaClass(item.showUvDelta)}>{formatDelta(item.showUvDelta)}</td>
                  <td>{formatPct(item.ctr)}</td>
                  <td className={deltaClass(item.ctrDelta)}>{formatDelta(item.ctrDelta, 'pct')}</td>
                  <td>{formatSeconds(item.interact)}</td>
                  <td className={deltaClass(item.interactDelta)}>{formatDelta(item.interactDelta, 'sec')}</td>
                  <td>{formatPct(item.skip)}</td>
                  <td>{item.showDays || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="library-empty tracking-detail-empty">
          <Search className="library-empty-icon" aria-hidden="true" />
          <p>{selection ? '此卡片已不在追踪明细中。' : '没有符合条件的卡片。'}</p>
          <Button variant="outline" onClick={resetFilters}>
            {selection ? '查看追踪明细' : '重置筛选'}
          </Button>
        </div>
      )}
    </section>
  );
};

export default TrackingDetails;
