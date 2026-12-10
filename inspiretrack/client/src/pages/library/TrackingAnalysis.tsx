import React, { useState } from 'react';
import { ArrowDown } from 'lucide-react';
import type { InterestCardMetric } from '@shared/api.interface';
import { Button } from '@client/src/components/ui/button';
import { ToggleGroup, ToggleGroupItem } from '@client/src/components/ui/toggle-group';
import { deltaClass, formatDelta, formatInt, formatPct, formatSeconds, getMetricId } from './tracking-format';

interface RankMetric {
  key: string;
  label: string;
  description: string;
  score: (item: InterestCardMetric) => number | null;
  format: (value: number) => string;
}

const RANK_METRICS: RankMetric[] = [
  {
    key: 'exposure',
    label: '总曝光',
    description: '按单张兴趣卡累计曝光 UV 排名',
    score: (item: InterestCardMetric) => item.showUvTotal,
    format: formatInt,
  },
  {
    key: 'gain',
    label: '曝光增量',
    description: '按较昨日新增的曝光 UV 排名，仅展示正增长',
    score: (item: InterestCardMetric) => (item.showUvDelta ?? 0) > 0 ? item.showUvDelta : null,
    format: formatDelta,
  },
  {
    key: 'ctr',
    label: '点击率',
    description: '仅纳入总曝光达到 100 UV 的兴趣卡',
    score: (item: InterestCardMetric) => item.showUvTotal >= 100 ? item.ctr : null,
    format: formatPct,
  },
  {
    key: 'duration',
    label: '互动时长',
    description: '按有互动用户的人均时长排名',
    score: (item: InterestCardMetric) => item.interact,
    format: formatSeconds,
  },
];

interface RankedCard {
  item: InterestCardMetric;
  value: number;
}

interface TrackingAnalysisProps {
  metrics: InterestCardMetric[];
  onInspect: (item: InterestCardMetric) => void;
}

const TrackingAnalysis: React.FC<TrackingAnalysisProps> = ({ metrics, onInspect }) => {
  const [metric, setMetric] = useState<RankMetric>(RANK_METRICS[0]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const ranked: RankedCard[] = metrics
    .flatMap((item: InterestCardMetric) => {
      if (!item.hasData) return [];
      const value: number | null = metric.score(item);
      return value !== null && Number.isFinite(value) ? [{ item, value }] : [];
    })
    .sort((a: RankedCard, b: RankedCard) => b.value - a.value)
    .slice(0, 5);
  const max: number = ranked[0]?.value ?? 0;
  const selected: InterestCardMetric | undefined =
    (ranked.find(({ item }: RankedCard) => getMetricId(item) === selectedId) ?? ranked[0])?.item;

  function changeMetric(key: string) {
    const next: RankMetric | undefined = RANK_METRICS.find((entry: RankMetric) => entry.key === key);
    if (!next) return;
    setMetric(next);
    setSelectedId(null);
  }

  return (
    <div className="tracking-analysis">
      <section className="tracking-section tracking-ranking" aria-labelledby="tracking-rank-title">
        <div className="tracking-section-heading">
          <div>
            <h3 id="tracking-rank-title">指标排行 <span>Top 5</span></h3>
            <p>{metric.description}</p>
          </div>
          <ToggleGroup type="single" value={metric.key} onValueChange={changeMetric}
            className="tracking-rank-switch" aria-label="排行指标" spacing={1}>
            {RANK_METRICS.map((entry: RankMetric) => (
              <ToggleGroupItem key={entry.key} value={entry.key}>{entry.label}</ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>
        {ranked.length ? (
          <ol className="tracking-rank-list" aria-label={`${metric.label}排行`}>
            {ranked.map(({ item, value }: RankedCard, index: number) => {
              const id: string = getMetricId(item);
              return (
                <li key={id}>
                  <Button type="button" variant="ghost" className="tracking-rank-row"
                    aria-controls="tracking-insight" aria-pressed={selected === item}
                    onClick={() => setSelectedId(id)}>
                    <span className="tracking-rank-index" aria-hidden="true">{index + 1}</span>
                    <span className="tracking-rank-name" title={item.name}>{item.name}</span>
                    <span className="tracking-rank-value">{metric.format(value)}</span>
                    <span className="tracking-rank-track" aria-hidden="true">
                      <span className="tracking-rank-bar" style={{ width: `${max > 0 ? value / max * 100 : 0}%` }} />
                    </span>
                  </Button>
                </li>
              );
            })}
          </ol>
        ) : <p className="tracking-inline-empty" role="status">当前指标没有符合条件的兴趣卡。</p>}
      </section>

      <section id="tracking-insight" className="tracking-section tracking-insight" aria-labelledby="tracking-insight-title">
        <div className="tracking-section-heading"><h3 id="tracking-insight-title">卡片表现</h3></div>
        {selected ? (
          <>
            <div className="tracking-insight-body" aria-live="polite">
              <h4>{selected.name}</h4>
              <p className="tracking-insight-id">{getMetricId(selected)}</p>
              <dl className="tracking-insight-metrics">
                <div>
                  <dt>总曝光 UV</dt>
                  <dd>
                    {formatInt(selected.showUvTotal)}
                    <small className={deltaClass(selected.showUvDelta)}>较昨日 {formatDelta(selected.showUvDelta)}</small>
                  </dd>
                </div>
                <div>
                  <dt>点击率</dt>
                  <dd>
                    {formatPct(selected.ctr)}
                    <small className={deltaClass(selected.ctrDelta)}>较昨日 {formatDelta(selected.ctrDelta, 'pct')}</small>
                  </dd>
                </div>
                <div>
                  <dt>有互动人均时长</dt>
                  <dd>
                    {formatSeconds(selected.interact)}
                    <small className={deltaClass(selected.interactDelta)}>较昨日 {formatDelta(selected.interactDelta, 'sec')}</small>
                  </dd>
                </div>
              </dl>
            </div>
            <Button type="button" variant="outline" className="tracking-drilldown" onClick={() => onInspect(selected)}>
              查看该卡明细 <ArrowDown aria-hidden="true" />
            </Button>
          </>
        ) : <p className="tracking-inline-empty">排行有数据后可查看卡片表现。</p>}
      </section>
    </div>
  );
};

export default TrackingAnalysis;
