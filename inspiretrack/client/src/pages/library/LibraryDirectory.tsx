import { useId, type FC } from 'react';
import { Gamepad2, Megaphone } from 'lucide-react';
import {
  LIBRARY_COLLECTIONS,
  LIBRARY_COLLECTION_LABELS,
  type LibraryCase,
  type LibraryCollection,
} from '@shared/api.interface';
import { Button } from '@client/src/components/ui/button';
import { getCategoryOptions, getCategoryValue, type LibraryFilterOption } from './library-options';
import './library-directory.css';

interface LibraryDirectoryProps {
  collection: LibraryCollection;
  cases: LibraryCase[];
  countsReady: boolean;
  category: string;
  onCollectionChange: (value: LibraryCollection) => void;
  onCategoryChange: (value: string) => void;
}

interface CountedCategory extends LibraryFilterOption {
  count: number;
}

function countCategories(collection: LibraryCollection, cases: LibraryCase[]): CountedCategory[] {
  const counts = new Map<string, number>();
  for (const item of cases) {
    const value: string = getCategoryValue(item);
    counts.set(value, (counts.get(value) ?? 0) + 1);
  }

  const categories: CountedCategory[] = getCategoryOptions(collection)
    .map((option: LibraryFilterOption) => ({ ...option, count: counts.get(option.value) ?? 0 }))
    .filter((option: CountedCategory) => option.count > 0);

  if (collection === 'marketing') categories.sort((a: CountedCategory, b: CountedCategory) => b.count - a.count);
  return categories;
}

const LibraryDirectory: FC<LibraryDirectoryProps> = ({
  collection, cases, countsReady, category, onCollectionChange, onCategoryChange,
}) => {
  const categoryHeadingId: string = useId();
  const categories: CountedCategory[] = countsReady ? countCategories(collection, cases) : [];
  const categoryLabel: string = collection === 'interest' ? '项目类型' : '玩法';
  const allLabel: string = collection === 'interest' ? '全部类型' : '全部玩法';

  return (
    <aside className="library-directory" aria-label="灵感库目录">
      <nav className="library-directory-collections" aria-label="选择灵感库">
        {LIBRARY_COLLECTIONS.map((value: LibraryCollection) => {
          const Icon = value === 'interest' ? Gamepad2 : Megaphone;
          const selected: boolean = collection === value;
          return (
            <Button
              key={value}
              type="button"
              variant="ghost"
              className="library-directory-entry library-directory-collection"
              aria-pressed={selected}
              onClick={() => onCollectionChange(value)}
            >
              <Icon aria-hidden="true" />
              <span className="library-directory-label">{LIBRARY_COLLECTION_LABELS[value]}</span>
              {selected && countsReady && <span className="library-directory-count">{cases.length}</span>}
            </Button>
          );
        })}
      </nav>
      {countsReady && (categories.length > 0 || category !== 'all') && (
        <section className="library-directory-categories" aria-labelledby={categoryHeadingId}>
          <h3 id={categoryHeadingId}>{categoryLabel}</h3>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="library-directory-entry library-directory-category"
            aria-pressed={category === 'all'}
            onClick={() => onCategoryChange('all')}
          >
            <span className="library-directory-label">{allLabel}</span>
          </Button>
          {categories.map((option: CountedCategory) => (
            <Button
              key={option.value}
              type="button"
              variant="ghost"
              size="sm"
              className="library-directory-entry library-directory-category"
              aria-pressed={category === option.value}
              onClick={() => onCategoryChange(option.value)}
            >
              <span className="library-directory-label">{option.label}</span>
              <span className="library-directory-count">{option.count}</span>
            </Button>
          ))}
        </section>
      )}
    </aside>
  );
};

export default LibraryDirectory;
