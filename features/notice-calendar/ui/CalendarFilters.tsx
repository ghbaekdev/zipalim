import { Star } from 'lucide-react';
import Link from 'next/link';

import {
  conditionsEntryPath,
  ConditionsOrigin,
} from '@/features/household-profiles/lib/conditionsOrigin';
import { saleProvinces } from '@/features/sale-filters/lib/saleSearchParams';

import { MyhomeKind } from '@/entities/housing-notices/model/types';

import { loginPath } from '@/shared/lib/auth/loginPath';
import { cn } from '@/shared/lib/cn';
import Button from '@/shared/ui/Button';
import FilterResetButton from '@/shared/ui/FilterResetButton';
import Select, { SelectItem } from '@/shared/ui/Select';

import { calendarHref, hasCalendarFilter, toCalendarSearch } from '../lib/calendarSearchParams';
import type { CalendarView } from '../lib/calendarSearchParams';

type Props = {
  view: CalendarView;
  today: string;
  signedIn: boolean;
  hasConditions: boolean;
  conditionsFailed: boolean;
  savedFailed: boolean;
  onChange: (next: CalendarView) => void;
  onReset: () => void;
};

const kinds = [
  { value: null, label: '전체' },
  { value: MyhomeKind.RENT, label: MyhomeKind.RENT },
  { value: MyhomeKind.SALE, label: MyhomeKind.SALE },
];

const toggleClass =
  'focus-visible:outline-ring inline-flex min-h-11.5 items-center gap-1.5 rounded-xl bg-white px-3.5 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 sm:text-[0.9375rem]';
const activeToggleClass =
  'hover:bg-hub-card-hover aria-pressed:bg-hub-filter-blue-surface aria-pressed:text-hub-filter-blue aria-pressed:hover:bg-hub-filter-blue-hover cursor-pointer';

export default function CalendarFilters({
  view,
  today,
  signedIn,
  hasConditions,
  conditionsFailed,
  savedFailed,
  onChange,
  onReset,
}: Props) {
  const savedLabel = (
    <>
      <Star aria-hidden="true" className="size-3.5 fill-current" />
      관심 공고
    </>
  );

  return (
    <div className="flex items-center gap-2 max-sm:-mx-4 max-sm:-my-1 max-sm:[scrollbar-width:none] max-sm:overflow-x-auto max-sm:px-4 max-sm:py-1 sm:flex-wrap [&>*]:shrink-0">
      <div
        role="group"
        aria-label="종류"
        className="bg-hub-line flex rounded-[0.875rem] p-[0.1875rem]"
      >
        {kinds.map(({ value, label }) => (
          <Button
            key={label}
            type="button"
            aria-pressed={view.kind === value}
            onClick={() => onChange({ ...view, kind: value })}
            className="text-hub-muted hover:text-hub-ink aria-pressed:text-hub-ink min-h-10 cursor-pointer rounded-[0.6875rem] px-3.5 text-sm font-semibold aria-pressed:bg-white aria-pressed:font-bold sm:text-[0.9375rem]"
          >
            {label}
          </Button>
        ))}
      </div>
      <Select
        aria-label="지역"
        appearance="filter"
        highlighted={view.region !== null}
        className={cn(
          'min-h-11.5 rounded-xl px-3.5 sm:text-[0.9375rem]',
          view.region === null && 'hover:bg-hub-card-hover bg-white',
        )}
        value={view.region ?? ''}
        onValueChange={(region) => onChange({ ...view, region: region || null })}
      >
        <SelectItem value="">지역</SelectItem>
        {saleProvinces.map((province) => (
          <SelectItem key={province} value={province}>
            {province}
          </SelectItem>
        ))}
      </Select>
      {signedIn ? (
        <Button
          type="button"
          aria-pressed={view.saved}
          disabled={savedFailed}
          onClick={() => onChange({ ...view, saved: !view.saved })}
          className={cn(
            toggleClass,
            savedFailed ? 'text-hub-muted cursor-not-allowed' : activeToggleClass,
          )}
        >
          {savedLabel}
        </Button>
      ) : (
        <Link
          href={loginPath(calendarHref({ ...view, saved: true }, today))}
          prefetch={false}
          className={cn(toggleClass, activeToggleClass)}
        >
          {savedLabel}
        </Link>
      )}
      {conditionsFailed ? (
        <span className={cn(toggleClass, 'text-hub-muted')}>내 조건을 불러오지 못했어요</span>
      ) : hasConditions ? (
        <Button
          type="button"
          aria-pressed={view.conditions}
          onClick={() => onChange({ ...view, conditions: !view.conditions })}
          className={cn(toggleClass, activeToggleClass)}
        >
          내 조건
        </Button>
      ) : (
        <Link
          href={conditionsEntryPath(ConditionsOrigin.CALENDAR, toCalendarSearch(view, today))}
          prefetch={false}
          className={cn(toggleClass, activeToggleClass)}
        >
          내 조건
        </Link>
      )}
      {hasCalendarFilter(view) && <FilterResetButton onClick={onReset} />}
    </div>
  );
}
