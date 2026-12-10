import React, { useId, useState } from 'react';
import { ChevronDown, ExternalLink, FolderPlus, Github, ImageOff, Link2, Smartphone, Star, type LucideIcon } from 'lucide-react';
import { CanRole } from '@lark-apaas/client-toolkit/auth';
import { MARKER_ROLE, type LibraryCase, type LibraryFolder } from '@shared/api.interface';
import { UserDisplay } from '@client/src/components/business-ui/user-display';
import { Button } from '@client/src/components/ui/button';
import {
  DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from '@client/src/components/ui/dropdown-menu';
import { Image } from '@client/src/components/ui/image';
import { Popover, PopoverContent, PopoverTrigger } from '@client/src/components/ui/popover';
import { Skeleton } from '@client/src/components/ui/skeleton';
import { Tooltip, TooltipContent, TooltipTrigger } from '@client/src/components/ui/tooltip';
import { getCategoryLabel, getSecondaryLabel } from './library-options';
import './case-card.css';
import { UniversalLink } from '@lark-apaas/client-toolkit/components/UniversalLink';

interface CaseCardProps {
  item: LibraryCase;
  canStar: boolean;
  isSaving: boolean;
  onStar: (item: LibraryCase) => void;
  folders: LibraryFolder[];
  onToggleFolder: (folderId: string, caseId: string) => void;
}

interface CaseLinkProps {
  url: string;
  label: string;
  title: string;
  icon: LucideIcon;
}

interface CaseExperienceProps {
  links: string[];
  title: string;
}

function externalUrl(value: string): string {
  return /^https?:\/\//i.test(value) ? value : '';
}

const CaseLink: React.FC<CaseLinkProps> = ({ url, label, title, icon: Icon }) => (
  <Tooltip>
    <TooltipTrigger asChild>
      <Button variant="ghost" size="icon" className="case-card-icon" asChild>
        <UniversalLink to={url} target="_blank" rel="noopener noreferrer" aria-label={`${label}，${title}`}>
          <Icon aria-hidden="true" />
        </UniversalLink>
      </Button>
    </TooltipTrigger>
    <TooltipContent sideOffset={6}>{label}</TooltipContent>
  </Tooltip>
);

const CaseExperience: React.FC<CaseExperienceProps> = ({ links, title }) => {
  if (!links.length) return null;

  if (links.length === 1) {
    return (
      <Button variant="secondary" size="sm" className="case-card-experience" asChild>
        <UniversalLink to={links[0]} target="_blank" rel="noopener noreferrer" aria-label={`体验，${title}`}>
          体验 <ExternalLink aria-hidden="true" />
        </UniversalLink>
      </Button>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="secondary" size="sm" className="case-card-experience"
          aria-label={`体验，${title}，${links.length} 个版本`}>
          体验 <ChevronDown aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        {links.map((url: string, index: number) => (
          <DropdownMenuItem key={url} asChild>
            <UniversalLink to={url} target="_blank" rel="noopener noreferrer">
              {index === 0 ? '体验' : `体验 ${index + 1}`}<ExternalLink aria-hidden="true" />
            </UniversalLink>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

const CaseStarActions: React.FC<CaseCardProps> = ({ item, canStar, isSaving, onStar, folders, onToggleFolder }) => {
  const starUsers: string[] = [...new Set(item.starUserIds)];
  const starLabel: string = item.starredByMe ? '取消标星' : '标星';

  return (
    <div className="case-card-stars" role="group" aria-label={`${item.titleZh} 的团队标星`}>
      {canStar && item.starredByMe && folders.length > 0 && (
        <DropdownMenu>
          <Tooltip>
            <TooltipTrigger asChild>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="case-card-icon" disabled={isSaving}
                  aria-label={`收藏分类，${item.titleZh}`}><FolderPlus aria-hidden="true" /></Button>
              </DropdownMenuTrigger>
            </TooltipTrigger>
            <TooltipContent>收藏分类</TooltipContent>
          </Tooltip>
          <DropdownMenuContent align="end">
            {folders.map((folder: LibraryFolder) => (
              <DropdownMenuCheckboxItem key={folder.id} checked={folder.caseIds.includes(item.id)}
                onSelect={(event: Event) => event.preventDefault()}
                onCheckedChange={() => onToggleFolder(folder.id, item.id)}>
                {folder.name}
              </DropdownMenuCheckboxItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
      {starUsers.length > 0 && (
        <div className="case-card-avatars">
          {starUsers.slice(0, 4).map((userId: string) => (
            <div className="case-card-avatar" key={userId}>
              <UserDisplay value={[userId]} showLabel={false} size="small" />
            </div>
          ))}
        </div>
      )}
      <Tooltip>
        {canStar ? (
          <CanRole roles={[MARKER_ROLE]}>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon" className="case-card-icon case-card-star"
                disabled={isSaving} aria-pressed={item.starredByMe}
                aria-label={`${starLabel}，${item.titleZh}`}
                onClick={() => onStar(item)}>
                <Star aria-hidden="true" fill={item.starredByMe ? 'currentColor' : 'none'} />
              </Button>
            </TooltipTrigger>
          </CanRole>
        ) : (
          <TooltipTrigger asChild>
            <span className="case-card-star-readonly" tabIndex={0} role="img"
              aria-label={`${item.titleZh}，仅授权成员可标星`}>
              <Star aria-hidden="true" fill={item.starredByMe ? 'currentColor' : 'none'} />
            </span>
          </TooltipTrigger>
        )}
        <TooltipContent sideOffset={6}>{canStar ? starLabel : '仅授权成员可标星'}</TooltipContent>
      </Tooltip>
      {starUsers.length > 0 ? (
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="ghost" size="sm" className="case-card-star-count"
              aria-label={`查看 ${item.starCount} 位标星成员`}>
              {item.starCount} 人
            </Button>
          </PopoverTrigger>
          <PopoverContent className="case-card-star-members" align="end" aria-label="已标星的成员">
            <p>已标星的成员</p>
            {starUsers.map((userId: string) => (
              <div key={userId} className="case-card-star-member">
                <UserDisplay value={[userId]} size="small" />
              </div>
            ))}
          </PopoverContent>
        </Popover>
      ) : <span className="case-card-star-count">{item.starCount} 人</span>}
    </div>
  );
};

interface CaseDescriptionProps {
  text: string;
  title: string;
}

const CaseDescription: React.FC<CaseDescriptionProps> = ({ text, title }) => {
  const [expanded, setExpanded] = useState<boolean>(false);
  const descriptionId: string = useId();
  const preview: string = text.match(/^.{1,72}/su)?.[0] ?? text;
  const hasMore: boolean = preview.length < text.length;
  const toggleLabel: string = expanded ? '收起简介' : '展开简介';

  return (
    <div>
      <p id={descriptionId} className="case-card-description">
        {hasMore && !expanded ? `${preview.trimEnd()}…` : text}
      </p>
      {hasMore && (
        <Button type="button" variant="ghost" size="sm" className="case-card-description-toggle"
          aria-label={`${toggleLabel}，${title}`} aria-expanded={expanded} aria-controls={descriptionId}
          onClick={() => setExpanded((previous: boolean) => !previous)}>
          {toggleLabel}
        </Button>
      )}
    </div>
  );
};

export const CaseCardSkeleton: React.FC = () => (
  <div className="case-card">
    <Skeleton className="case-card-preview w-full rounded-none" />
    <div className="case-card-body">
      <Skeleton className="h-5 w-24" />
      <Skeleton className="h-5 w-3/4" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-4/5" />
      <Skeleton className="h-4 w-1/2" />
      <div className="case-card-footer">
        <Skeleton className="h-8 w-16" />
        <Skeleton className="ml-auto h-8 w-14" />
      </div>
    </div>
  </div>
);

const CaseCard: React.FC<CaseCardProps> = (props) => {
  const { item } = props;
  const [failedImage, setFailedImage] = useState<string>('');
  const links: string[] = [...new Set([item.liveUrl, ...item.additionalLiveUrls]
    .map(externalUrl).filter(Boolean))];
  const socialUrl: string = externalUrl(item.demoUrl);
  const sourceUrl: string = externalUrl(item.sourceUrl);
  const metadata: string = [
    item.creator,
    item.collection === 'interest' ? item.tools : '',
    item.region,
    item.date !== 'unknown' ? item.date : '',
    item.format,
  ].filter(Boolean).join(' · ');
  const created: Date | null = item.createdAt ? new Date(item.createdAt) : null;
  const createdMs: number = created?.getTime() ?? NaN;
  const age: number = Date.now() - createdMs;
  const isNew: boolean = Number.isFinite(createdMs) && age >= 0 && age < 7 * 86400000;

  return (
    <article className="case-card" data-case-id={item.id}>
      <div className="case-card-preview">
        {item.image && failedImage !== item.image ? (
          <Image src={item.image} alt={`${item.titleZh} 项目封面`} loading="lazy"
            onError={() => setFailedImage(item.image)}
            sizes="(max-width: 699px) 100vw, (max-width: 1100px) 50vw, (max-width: 1399px) 33vw, 25vw" />
        ) : (
          <div className="case-card-preview-empty">
            <ImageOff aria-hidden="true" /><span>暂无封面</span>
          </div>
        )}
        {item.mobile === 'yes' && (
          <span className="case-card-preview-caption"><Smartphone aria-hidden="true" />支持手机体验</span>
        )}
      </div>

      <div className="case-card-body">
        <div className="case-card-taxonomy">
          <span className="case-card-category">{getCategoryLabel(item)}</span>
          <span>{getSecondaryLabel(item)}</span>
        </div>
        <h5 className="case-card-title">
          {item.titleZh}{isNew && <span className="case-card-new">新</span>}
        </h5>
        {item.whyZh && <CaseDescription text={item.whyZh} title={item.titleZh} />}
        {(metadata || (created && Number.isFinite(createdMs))) && (
          <div className="case-card-metadata">
            {metadata && <p>{metadata}</p>}
            {created && Number.isFinite(createdMs) && (
              <p>收录于 <time dateTime={created.toISOString()}>{created.toLocaleDateString('zh-CN')}</time></p>
            )}
          </div>
        )}
        <footer className="case-card-footer">
          {(links.length > 0 || socialUrl || sourceUrl) && (
            <div className="case-card-links" role="group" aria-label={`${item.titleZh} 的相关链接`}>
              <CaseExperience links={links} title={item.titleZh} />
              {socialUrl && <CaseLink url={socialUrl} label="社媒" title={item.titleZh} icon={Link2} />}
              {sourceUrl && <CaseLink url={sourceUrl} label="来源" title={item.titleZh} icon={Github} />}
            </div>
          )}
          <CaseStarActions {...props} />
        </footer>
      </div>
    </article>
  );
};

export default CaseCard;
