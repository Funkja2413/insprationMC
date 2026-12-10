import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BookOpen, ExternalLink, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { isInterestCardId, type InterestCardMetric, type LibraryTrackingResponse } from '@shared/api.interface';
import { Button } from '@client/src/components/ui/button';
import { Input } from '@client/src/components/ui/input';
import { Skeleton } from '@client/src/components/ui/skeleton';
import { library } from '@client/src/api';
import TrackingAnalysis from './TrackingAnalysis';
import TrackingDetails from './TrackingDetails';
import { formatInt, getMetricId } from './tracking-format';
import './tracking.css';
import { UniversalLink } from '@lark-apaas/client-toolkit/components/UniversalLink';

const TrackingAddForm: React.FC<{ canStar: boolean; loggedIn: boolean; permissionsLoading: boolean }> = ({
  canStar, loggedIn, permissionsLoading,
}) => {
  const [cardId, setCardId] = useState<string>('');
  const queryClient = useQueryClient();
  const add = useMutation({
    retry: false,
    mutationFn: (id: string) => library.addTracking(id),
    onSuccess: (result) => {
      void queryClient.invalidateQueries({ queryKey: ['library', 'tracking'] });
      setCardId('');
      if (result.alreadyTracked && result.metric.status === 'ready') toast.success('这张卡已在追踪中');
      else if (result.alreadyTracked) toast.success('已在待刷新列表，下次看板会带上');
      else toast.success('已加入追踪，指标会在每天 10:00 刷新后出现');
    },
    onError: (error: unknown) => toast.error(library.getLibraryErrorMessage(error, '加入追踪失败，请重试')),
  });
  const normalized = cardId.trim();
  const valid = isInterestCardId(normalized);

  if (permissionsLoading) return null;
  if (!canStar) {
    return (
      <p className="tracking-add-hint">
        {loggedIn ? '当前账号可浏览追踪数据。添加兴趣卡需要标星权限。' : '登录并拥有标星权限后，可以在这里添加兴趣卡。'}
      </p>
    );
  }

  return (
    <form className="tracking-add" onSubmit={(event) => {
      event.preventDefault();
      if (!valid || add.isPending) return;
      add.mutate(normalized);
    }}>
      <Input
        aria-label="兴趣卡 ID"
        placeholder="输入兴趣卡 ID，例如 tt…01 或 tt…22"
        value={cardId}
        maxLength={32}
        onChange={(event) => setCardId(event.target.value)}
      />
      <Button type="submit" disabled={!valid || add.isPending}>加入追踪</Button>
      <p className="tracking-add-hint">
        {normalized && !valid ? 'ID 需为 tt 开头、以 01 或 22 结尾。' : '加入后先出现在列表中，曝光等指标在每天 10:00 刷新后补上。'}
      </p>
    </form>
  );
};

interface TrackingPanelProps {
  canStar: boolean;
  loggedIn: boolean;
  permissionsLoading: boolean;
}

interface TrackingOverviewProps {
  data: LibraryTrackingResponse;
}

const TrackingOverview: React.FC<TrackingOverviewProps> = ({ data }) => (
  <dl className="tracking-overview" data-ai-section-type="card-stat" aria-label="追踪总览">
    <div className="tracking-stat tracking-stat-primary">
      <dt>追踪兴趣卡</dt>
      <dd>{formatInt(data.total)} <small>张</small></dd>
    </div>
    <div className="tracking-stat">
      <dt>已有指标</dt>
      <dd>{formatInt(data.withData)} <small>张</small></dd>
    </div>
    <div className="tracking-stat">
      <dt>待刷新</dt>
      <dd>{formatInt(data.pending)} <small>张</small></dd>
    </div>
  </dl>
);

const TrackingSkeleton: React.FC = () => (
  <div aria-label="正在读取追踪数据" role="status" aria-busy="true" className="tracking-skeleton-lines">
    <div className="tracking-overview" aria-hidden="true">
      {Array.from({ length: 3 }, (_, index: number) => (
        <div className="tracking-stat" key={index}>
          <Skeleton className="h-4 w-20" />
          <Skeleton className="mt-3 h-8 w-16" />
        </div>
      ))}
    </div>
    <div className="tracking-analysis" aria-hidden="true">
      <div className="tracking-section">
        <Skeleton className="mb-5 h-6 w-32" />
        {Array.from({ length: 5 }, (_, index: number) => <Skeleton key={index} className="mb-3 h-9 w-full" />)}
      </div>
      <div className="tracking-section">
        <Skeleton className="mb-5 h-6 w-28" />
        <Skeleton className="h-36 w-full" />
      </div>
    </div>
  </div>
);

interface TrackingSelection {
  id: string;
  name: string;
}

const TrackingPanel: React.FC<TrackingPanelProps> = ({ canStar, loggedIn, permissionsLoading }) => {
  const [selection, setSelection] = useState<TrackingSelection | null>(null);
  const query = useQuery({
    queryKey: ['library', 'tracking'],
    queryFn: () => library.getTracking(),
    staleTime: 60_000,
  });
  const data: LibraryTrackingResponse | undefined = query.data;

  function inspect(item: InterestCardMetric) {
    setSelection({ id: getMetricId(item), name: item.name });
    requestAnimationFrame(() => {
      const heading: HTMLElement | null = document.getElementById('tracking-details-title');
      heading?.focus({ preventScroll: true });
      document.getElementById('tracking-details')?.scrollIntoView({ block: 'start' });
    });
  }

  return (
    <main className="library-main tracking-panel">
      <header className="tracking-hero">
        <div>
          <h2>兴趣卡追踪</h2>
          <p className="tracking-sub">{data?.snapshotDate ? `数据快照 · ${data.snapshotDate}` : '线上分发数据'}</p>
        </div>
        <div className="tracking-hero-actions">
          {data?.dashboardUrl && (
            <Button variant="outline" asChild>
              <UniversalLink to={data.dashboardUrl} target="_blank" rel="noreferrer">
                完整看板 <ExternalLink aria-hidden="true" />
              </UniversalLink>
            </Button>
          )}
          <Button variant="outline" onClick={() => void query.refetch()} disabled={query.isFetching}>
            <RefreshCw aria-hidden="true" />{query.isFetching ? '正在刷新' : '刷新'}
          </Button>
        </div>
      </header>
      {query.isLoading && <TrackingSkeleton />}
      {query.isError && (
        <div className={data ? 'library-notice' : 'library-empty'} role="alert">
          <p>{library.getLibraryErrorMessage(query.error, '追踪数据暂时无法读取')}</p>
        </div>
      )}
      {data && (
        <>
          <TrackingOverview data={data} />
          {data.metrics.length > 0 ? (
            <TrackingAnalysis metrics={data.metrics} onInspect={inspect} />
          ) : (
            <div className="library-empty tracking-section">
              <BookOpen className="library-empty-icon" aria-hidden="true" />
              <p>暂无追踪数据</p>
            </div>
          )}
          <TrackingAddForm canStar={canStar} loggedIn={loggedIn} permissionsLoading={permissionsLoading} />
          {data.metrics.length > 0 && (
            <TrackingDetails metrics={data.metrics} selection={selection} onClearSelection={() => setSelection(null)} />
          )}
        </>
      )}
    </main>
  );
};

export default TrackingPanel;
