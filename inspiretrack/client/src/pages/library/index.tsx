import React, { useEffect, useId, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BookOpen, LogIn, RefreshCw, Search, X } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { authClient, ROLE_SUBJECT, useAuth } from '@lark-apaas/client-toolkit/auth';
import {
  isLibraryCollection,
  LIBRARY_COLLECTION_LABELS,
  MARKER_ROLE,
  type LibraryCase,
  type LibraryCollection,
  type LibraryFolder,
} from '@shared/api.interface';
import { UserDisplay } from '@client/src/components/business-ui/user-display';
import { Button } from '@client/src/components/ui/button';
import { Checkbox } from '@client/src/components/ui/checkbox';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@client/src/components/ui/alert-dialog';
import { Input } from '@client/src/components/ui/input';
import { Skeleton } from '@client/src/components/ui/skeleton';
import { Tabs, TabsContent } from '@client/src/components/ui/tabs';
import { ToggleGroup, ToggleGroupItem } from '@client/src/components/ui/toggle-group';
import { library } from '@client/src/api';
import CaseCard, { CaseCardSkeleton } from './CaseCard';
import LibraryDirectory from './LibraryDirectory';
import LibraryFilters, { EMPTY_FILTERS, selectLibraryCategory, type LibraryFilterState } from './LibraryFilters';
import LibraryHeader from './LibraryHeader';
import {
  getCategoryOptions, getCategoryValue, getSearchLabels, getSecondaryGroups, getSecondaryValue,
  type LibraryFilterGroup, type LibraryFilterOption,
} from './library-options';
import TrackingPanel from './TrackingPanel';
import { useLibrary } from './use-library';
import './library.css';

type LibraryTab = 'all' | 'starred';
type MainTab = 'inspiration' | 'tracking';
const PAGE_SIZE = 36;

function inTab(item: LibraryCase, tab: LibraryTab): boolean {
  return tab === 'all' || item.starCount > 0;
}

function timeBucket(value: string | null): string {
  if (!value) return '时间未知';
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return '时间未知';
  const today = new Date();
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
  const days = Math.floor((start - new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()) / 86400000);
  if (days <= 0) return '今天';
  if (days === 1) return '昨天';
  if (days < 7) return '最近 7 天';
  if (days < 30) return '最近 30 天';
  return '更早';
}

function matchesFilters(item: LibraryCase, query: string, filters: LibraryFilterState): boolean {
  if (filters.category !== 'all' && getCategoryValue(item) !== filters.category) return false;
  if (filters.secondary !== 'all' && getSecondaryValue(item) !== filters.secondary) return false;
  if (!query.trim()) return true;
  const text: string = [
    item.titleZh, item.creator, item.tools, item.region, item.format, item.whyZh,
    item.styleZh, item.availabilityZh, ...item.tags, ...getSearchLabels(item),
  ].filter(Boolean).join(' ').toLocaleLowerCase();
  return !query.trim() || text.includes(query.trim().toLocaleLowerCase());
}

const LibrarySkeleton: React.FC = () => (
  <div className="library-grid" aria-label="正在读取案例" aria-busy="true">
    {Array.from({ length: 5 }, (_, index: number) => <CaseCardSkeleton key={index} />)}
  </div>
);

interface LibraryViewProps {
  collection: LibraryCollection;
  tab: LibraryTab;
  mainTab: MainTab;
  data: ReturnType<typeof useLibrary>;
  onCollectionChange: (value: LibraryCollection) => void;
  onTabChange: (value: LibraryTab) => void;
  onMainTabChange: (value: MainTab) => void;
}

const LibraryView: React.FC<LibraryViewProps> = ({ collection, tab, mainTab, data, onCollectionChange,
  onTabChange, onMainTabChange }) => {
  const [search, setSearch] = useState<string>('');
  const [filters, setFilters] = useState<LibraryFilterState>(EMPTY_FILTERS);
  const [folderFilter, setFolderFilter] = useState<string>('all');
  const [folderName, setFolderName] = useState<string>('');
  const [shownCount, setShownCount] = useState<number>(PAGE_SIZE);
  const starFilterId: string = useId();
  const loadMoreRef = useRef<HTMLDivElement | null>(null);
  const queryClient = useQueryClient();
  const { cases, session, star } = data;
  const { ability, isLoading: permissionsLoading } = useAuth();
  const items: LibraryCase[] = (cases.data?.cases ?? [])
    .filter((item: LibraryCase) => item.collection === collection);
  const canStar: boolean = session.data?.canStar === true && !permissionsLoading
    && ability.can(MARKER_ROLE, ROLE_SUBJECT);
  const folderKey = ['library', 'folders', collection, session.data?.user?.userId];
  const folderQuery = useQuery({ queryKey: folderKey,
    queryFn: () => library.getFolders(collection), enabled: canStar });
  const folders: LibraryFolder[] = folderQuery.data?.folders ?? [];
  const folderSave = useMutation({ mutationFn: (next: LibraryFolder[]) => library.saveFolders({ collection, folders: next }),
    onSuccess: (result) => queryClient.setQueryData(folderKey, result),
    onError: (error: unknown) => toast.error(library.getLibraryErrorMessage(error, '收藏夹保存失败')) });
  const hasFilters: boolean = filters.category !== 'all' || filters.secondary !== 'all';
  const scoped: LibraryCase[] = items.filter((item: LibraryCase) => inTab(item, tab));
  const selectedFolder = folders.find((folder: LibraryFolder) => folder.id === folderFilter);
  const visible: LibraryCase[] = scoped.filter((item: LibraryCase) => matchesFilters(item, search, filters)
    && (tab !== 'starred' || folderFilter === 'all'
      || (item.starredByMe && (folderFilter === 'mine' || selectedFolder?.caseIds.includes(item.id)))));
  const categoryLabel: string | undefined = getCategoryOptions(collection)
    .find((option: LibraryFilterOption) => option.value === filters.category)?.label;
  const secondaryLabel: string | undefined = getSecondaryGroups(collection, filters.category)
    .flatMap((group: LibraryFilterGroup) => group.options)
    .find((option: LibraryFilterOption) => option.value === filters.secondary)?.label;
  const getTime = (item: LibraryCase): string | null => tab === 'all' ? item.createdAt
    : folderFilter === 'all' ? item.latestStarredAt : item.myStarredAt;
  visible.sort((a: LibraryCase, b: LibraryCase) =>
    new Date(getTime(b) ?? 0).getTime() - new Date(getTime(a) ?? 0).getTime());
  const grouped = new Map<string, LibraryCase[]>();
  for (const item of visible) {
    const label = timeBucket(getTime(item));
    const group = grouped.get(label);
    if (group) group.push(item);
    else grouped.set(label, [item]);
  }
  let remaining = shownCount;
  const shownGroups = Array.from(grouped.entries()).map(([label, group]) => {
    const shown = group.slice(0, remaining);
    remaining = Math.max(0, remaining - shown.length);
    return { label, count: group.length, shown };
  }).filter((group) => group.shown.length > 0);
  const hasMore = shownCount < visible.length;

  useEffect(() => {
    setShownCount(PAGE_SIZE);
  }, [tab, search, filters.category, filters.secondary, folderFilter]);

  useEffect(() => {
    const target = loadMoreRef.current;
    if (!target || !hasMore || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        setShownCount((count) => count + PAGE_SIZE);
      }
    }, { rootMargin: '600px' });
    observer.observe(target);
    return () => observer.disconnect();
  }, [hasMore, shownCount, tab, mainTab, search, filters.category, filters.secondary, folderFilter]);

  function addFolder() {
    const name = folderName.trim();
    if (!name || !folderQuery.isSuccess || folderSave.isPending) return;
    if (folders.some((folder) => folder.name === name)) { toast.error('已有同名收藏夹'); return; }
    folderSave.mutate([...folders, { id: crypto.randomUUID(), name, caseIds: [] }], {
      onSuccess: () => setFolderName(''),
    });
  }

  function toggleFolder(folderId: string, caseId: string) {
    folderSave.mutate(folders.map((folder: LibraryFolder) => folder.id !== folderId ? folder : {
      ...folder, caseIds: folder.caseIds.includes(caseId)
        ? folder.caseIds.filter((id: string) => id !== caseId) : [...folder.caseIds, caseId],
    }));
  }

  function login() {
    const result = authClient.session.redirectToLogin();
    if (result.error) toast.error(result.error.message || '暂时无法打开飞书登录');
  }

  function changeStarFilter(value: boolean | 'indeterminate') {
    if (value === true) setFolderFilter('all');
    onTabChange(value === true ? 'starred' : 'all');
  }

  function starCase(item: LibraryCase) {
    star.mutate({ caseId: item.id, active: !item.starredByMe, requestId: crypto.randomUUID() }, {
      onSuccess: () => toast.success(item.starredByMe ? '已取消本人标星' : '标星已保存'),
      onError: (error: unknown) => toast.error(library.getLibraryErrorMessage(error, '标星保存失败，请重试')),
    });
  }

  function emptyMessage(): string {
    if (search.trim() || hasFilters) return '没有匹配的案例，试试调整搜索或清空筛选。';
    if (tab === 'starred' && folderFilter === 'mine') return '你还没有标星，点击案例上的星星即可收藏。';
    if (tab === 'starred' && folderFilter !== 'all') return '这个收藏夹还没有案例，可通过案例卡片上的文件夹按钮添加。';
    if (tab === 'starred') return '这里还没有标星案例。';
    return `${LIBRARY_COLLECTION_LABELS[collection]}还没有案例，新的灵感会展示在这里。`;
  }

  return (
    <Tabs value={mainTab} onValueChange={(value: string) => {
      if (value === 'inspiration' || value === 'tracking') onMainTabChange(value);
    }} className="library-shell">
      <LibraryHeader account={session.isLoading ? <Skeleton className="h-8 w-24" /> : session.data?.loggedIn ? (
        <>
          {session.data.user && <UserDisplay value={[session.data.user.userId]} size="small" />}
          <span className="library-access-label">{canStar ? '可标星' : permissionsLoading ? '确认权限中' : '浏览模式'}</span>
        </>
      ) : (
        <Button size="sm" variant="outline" onClick={login}><LogIn aria-hidden="true" />飞书登录</Button>
      )} />
      <TabsContent value="inspiration" className="library-section-content library-inspiration">
        <header className="library-page-heading"><h2>灵感库</h2></header>
        <div className="library-inspiration-body">
          <LibraryDirectory collection={collection} cases={items} countsReady={cases.isSuccess}
            category={filters.category} onCollectionChange={onCollectionChange}
            onCategoryChange={(category: string) => setFilters(selectLibraryCategory(collection, filters, category))} />
          <main className="library-inspiration-results">
            <div className="library-results-toolbar">
              <div className="library-search">
                <Search aria-hidden="true" />
                <Input type="search"
                  aria-label={collection === 'marketing' ? '搜索品牌、玩法或关键词' : '搜索项目、工具或关键词'}
                  placeholder={collection === 'marketing' ? '搜索品牌 / 玩法 / 关键词' : '搜索项目 / 工具 / 关键词'}
                  value={search} onChange={(event: React.ChangeEvent<HTMLInputElement>) => setSearch(event.target.value)} />
              </div>
              <LibraryFilters collection={collection} filters={filters} cases={items} onChange={setFilters} />
              <label className="library-star-filter" htmlFor={starFilterId}>
                <Checkbox id={starFilterId} checked={tab === 'starred'} onCheckedChange={changeStarFilter} />
                仅看标星
              </label>
            </div>
            {hasFilters && (
              <div className="library-active-filters" aria-label="已选筛选条件">
                {categoryLabel && <span>{categoryLabel}</span>}
                {secondaryLabel && <span>{secondaryLabel}</span>}
                <Button variant="ghost" size="sm" onClick={() => setFilters(EMPTY_FILTERS)}><X aria-hidden="true" />清空筛选</Button>
              </div>
            )}
            {tab === 'starred' && <div className="library-folder-bar" aria-label="收藏夹筛选">
              <span className="library-folder-label">收藏夹</span>
              <ToggleGroup type="single" value={folderFilter} onValueChange={(value: string) => {
                if (value) setFolderFilter(value);
              }} className="library-folder-tabs" aria-label="选择标星收藏夹">
                <ToggleGroupItem value="all">全部标星</ToggleGroupItem>
                {canStar && <ToggleGroupItem value="mine">我的标星</ToggleGroupItem>}
                {folders.map((folder: LibraryFolder) => <ToggleGroupItem value={folder.id} key={folder.id}>
                  {folder.name}
                </ToggleGroupItem>)}
              </ToggleGroup>
              {canStar && <div className="library-folder-manage">
              <Input aria-label="新收藏夹名称" placeholder="输入新收藏夹名称" maxLength={40} value={folderName}
                onChange={(event: React.ChangeEvent<HTMLInputElement>) => setFolderName(event.target.value)}
                onKeyDown={(event: React.KeyboardEvent<HTMLInputElement>) => { if (event.key === 'Enter') addFolder(); }} />
              <Button variant="outline" disabled={!folderName.trim() || folderSave.isPending || !folderQuery.isSuccess} onClick={addFolder}>新建</Button>
              {selectedFolder && <AlertDialog><AlertDialogTrigger asChild>
                <Button variant="ghost" disabled={folderSave.isPending}>删除收藏夹</Button>
              </AlertDialogTrigger><AlertDialogContent><AlertDialogHeader>
                <AlertDialogTitle>删除“{selectedFolder.name}”？</AlertDialogTitle>
                <AlertDialogDescription>收藏夹中的案例仍会保留在我的标星中。</AlertDialogDescription>
              </AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>取消</AlertDialogCancel>
                <AlertDialogAction onClick={() => {
                  folderSave.mutate(folders.filter((folder: LibraryFolder) => folder.id !== selectedFolder.id));
                  setFolderFilter('all');
                }}>删除收藏夹</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>}
              {folderQuery.isError && <span role="alert">收藏夹加载失败，请刷新重试</span>}
              </div>}
            </div>}
            <div className="library-results-heading">
              <h3>{LIBRARY_COLLECTION_LABELS[collection]}{categoryLabel ? ` · ${categoryLabel}` : ''}</h3>
              {cases.isSuccess && <span role="status">{visible.length.toLocaleString('zh-CN')} 个案例</span>}
            </div>
            {session.isError && (
              <div className="library-notice" role="status">
                暂时无法确认标星权限，案例仍可浏览。
                <Button variant="ghost" size="sm" onClick={() => void session.refetch()}>重试</Button>
              </div>
            )}
            {cases.isLoading ? <LibrarySkeleton /> : cases.isError ? (
              <div className="library-empty" role="alert">
                <p>{library.getLibraryErrorMessage(cases.error, '案例暂时无法读取')}</p>
                <Button variant="outline" onClick={() => void cases.refetch()}><RefreshCw aria-hidden="true" />重新加载</Button>
              </div>
            ) : visible.length ? (
              <>
              {shownGroups.map(({ label, count, shown }) => (
                <section key={label} className="library-time-section">
                  <h4 className="library-time-heading">{label}<span>{count}</span></h4>
                  <div className="library-grid" data-ai-section-type="card-list">
                    {shown.map((item: LibraryCase) => <CaseCard key={item.id} item={item} canStar={canStar}
                      isSaving={star.isPending || folderSave.isPending} onStar={starCase} folders={folders}
                      onToggleFolder={toggleFolder} />)}
                  </div>
                </section>
              ))}
              {hasMore && <div ref={loadMoreRef} className="library-load-more">
                <Button variant="outline" onClick={() => setShownCount((count) => count + PAGE_SIZE)}>
                  加载更多案例（已显示 {Math.min(shownCount, visible.length)} / {visible.length}）
                </Button>
              </div>}
              </>
            ) : (
              <div className="library-empty">
                <BookOpen className="library-empty-icon" aria-hidden="true" />
                <p>{emptyMessage()}</p>
                {(hasFilters || search.trim()) && (
                  <Button variant="ghost" onClick={() => { setFilters(EMPTY_FILTERS); setSearch(''); }}>清空搜索和筛选</Button>
                )}
              </div>
            )}
            <footer className="library-footer">
              <p>全部标星汇总所有成员；我的标星和收藏夹属于当前账号，取消标星只撤回自己的标星。</p>
              {session.data?.loggedIn && !canStar && !permissionsLoading && <p>当前账号可浏览，标星权限由管理员分配。</p>}
            </footer>
          </main>
        </div>
      </TabsContent>
      <TabsContent value="tracking" className="library-section-content">
        <TrackingPanel canStar={canStar} loggedIn={session.data?.loggedIn === true} permissionsLoading={permissionsLoading} />
      </TabsContent>
    </Tabs>
  );
};

const LibraryPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const mainTab: MainTab = searchParams.get('view') === 'tracking' ? 'tracking' : 'inspiration';
  const [tabs, setTabs] = useState<Record<LibraryCollection, LibraryTab>>({ interest: 'all', marketing: 'all' });
  const collectionParam: string = searchParams.get('collection') ?? '';
  const collection: LibraryCollection = isLibraryCollection(collectionParam) ? collectionParam : 'interest';
  const data: ReturnType<typeof useLibrary> = useLibrary(collection);

  function changeCollection(value: LibraryCollection) {
    if (value === collection) return;
    setSearchParams((previous: URLSearchParams) => {
      const next: URLSearchParams = new URLSearchParams(previous);
      next.set('collection', value);
      return next;
    });
  }

  function changeMainTab(value: MainTab) {
    if (value === mainTab) return;
    setSearchParams((previous: URLSearchParams) => {
      const next: URLSearchParams = new URLSearchParams(previous);
      if (value === 'tracking') next.set('view', value);
      else next.delete('view');
      return next;
    });
  }

  return (
    <LibraryView key={collection} collection={collection} tab={tabs[collection]} mainTab={mainTab} data={data}
      onCollectionChange={changeCollection}
      onMainTabChange={changeMainTab}
      onTabChange={(tab: LibraryTab) => setTabs((previous: Record<LibraryCollection, LibraryTab>) => ({
        ...previous, [collection]: tab,
      }))} />
  );
};

export default LibraryPage;
