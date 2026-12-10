import React from 'react';
import type { LibraryCase, LibraryCollection } from '@shared/api.interface';
import { isInterestSubtype } from '@shared/interest-taxonomy';
import {
  Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue,
} from '@client/src/components/ui/select';
import {
  getCategoryOptions,
  getCategoryValue,
  getSecondaryGroups,
  getSecondaryValue,
  type LibraryFilterGroup,
  type LibraryFilterOption,
} from './library-options';

export interface LibraryFilterState {
  category: string;
  secondary: string;
}

export const EMPTY_FILTERS: LibraryFilterState = { category: 'all', secondary: 'all' };

export function selectLibraryCategory(
  collection: LibraryCollection, filters: LibraryFilterState, category: string,
): LibraryFilterState {
  const keepSecondary: boolean = collection !== 'interest' || category === 'all'
    || isInterestSubtype(category, filters.secondary);
  return { category, secondary: keepSecondary ? filters.secondary : 'all' };
}

interface LibraryFiltersProps {
  collection: LibraryCollection;
  filters: LibraryFilterState;
  cases: LibraryCase[];
  onChange: (filters: LibraryFilterState) => void;
}

interface FilterSelectProps {
  label: string;
  value: string;
  groups: LibraryFilterGroup[];
  cases: LibraryCase[];
  getValue: (item: LibraryCase) => string;
  onChange: (value: string) => void;
  rankByCount?: boolean;
  mobileOnly?: boolean;
}

interface RankedFilterOption extends LibraryFilterOption {
  count: number;
}

const FilterSelect: React.FC<FilterSelectProps> = ({
  label, value, groups, cases, getValue, onChange, rankByCount, mobileOnly,
}) => {
  const counts = new Map<string, number>();
  for (const item of cases) {
    const key: string = getValue(item);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const selectedLabel: string = groups
    .flatMap((group: LibraryFilterGroup) => group.options)
    .find((option: LibraryFilterOption) => option.value === value)?.label ?? `${label} · 全部`;

  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger aria-label={label} className={mobileOnly ? 'library-select library-select-mobile' : 'library-select'}>
        <SelectValue>{selectedLabel}</SelectValue>
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="all">{label} · 全部（{cases.length}）</SelectItem>
        {groups.map((group: LibraryFilterGroup) => {
          const options: RankedFilterOption[] = group.options.map((option: LibraryFilterOption) => ({
            ...option, count: counts.get(option.value) ?? 0,
          }));
          if (rankByCount) options.sort((a: RankedFilterOption, b: RankedFilterOption) => b.count - a.count);
          return (
            <SelectGroup key={group.label ?? label}>
              {group.label && <SelectLabel>{group.label}</SelectLabel>}
              {options.map((option: RankedFilterOption) => (
                <SelectItem key={option.value} value={option.value} disabled={group.disabled || option.count === 0}>
                  {option.label}{!group.disabled && ` · ${option.count} 个`}
                </SelectItem>
              ))}
            </SelectGroup>
          );
        })}
      </SelectContent>
    </Select>
  );
};

const LibraryFilters: React.FC<LibraryFiltersProps> = ({ collection, filters, cases, onChange }) => {
  const isInterest: boolean = collection === 'interest';
  const secondaryCases: LibraryCase[] = isInterest && filters.category !== 'all'
    ? cases.filter((item: LibraryCase) => getCategoryValue(item) === filters.category)
    : cases;

  return (
    <div className="library-filter-selects">
      <FilterSelect label={isInterest ? '项目类型' : '玩法'}
        value={filters.category} groups={[{ options: getCategoryOptions(collection) }]}
        cases={cases} getValue={getCategoryValue} rankByCount={!isInterest} mobileOnly
        onChange={(category: string) => onChange(selectLibraryCategory(collection, filters, category))} />
      <FilterSelect label={isInterest ? '子类' : '行业'}
        value={filters.secondary} groups={getSecondaryGroups(collection, filters.category)}
        cases={secondaryCases} getValue={getSecondaryValue} rankByCount={!isInterest}
        onChange={(secondary: string) => onChange({ ...filters, secondary })} />
    </div>
  );
};

export default LibraryFilters;
