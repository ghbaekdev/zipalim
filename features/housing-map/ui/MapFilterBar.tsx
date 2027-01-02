'use client';

import { Check, ChevronDown, SlidersHorizontal } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

import {
  conditionsEntryPath,
  ConditionsOrigin,
} from '@/features/household-profiles/lib/conditionsOrigin';

import { cn } from '@/shared/lib/cn';
import { shortRegion } from '@/shared/lib/geo/shortRegion';

import { areaValue, MapFilterSection, priceValue } from '../lib/mapFilterOptions';
import { type MapFilters, toMapSearch } from '../lib/mapSearchParams';
import type { MapListNotice } from '../model/types';
import MapFilterSheet from './MapFilterSheet';

type Props = {
  notices: MapListNotice[];
  /** 고를 수 있는 지역. 접수 종료 공고를 받기 전에도 모두 있다. */
  regions: string[];
  closedLoading: boolean;
  /** 접수 종료를 골라 그 공고가 필요해졌을 때 */
  onClosedNeeded: () => void;
  filters: MapFilters;
  onChange: (next: MapFilters) => void;
  hasConditions: boolean;
  conditionsFailed: boolean;
  /** 모바일 머리줄처럼 한 줄로 두고 가로로 넘긴다. */
  scroll?: boolean;
  className?: string;
};

const chipClass =
  'focus-visible:outline-ring inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-1 rounded-full px-3.5 text-sm font-semibold whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 [&_svg]:size-3.5';
const plainChipClass = 'bg-hub-filter-surface hover:bg-hub-filter-hover text-hub-ink';
const onChipClass =
  'bg-hub-filter-blue-surface text-hub-filter-blue hover:bg-hub-filter-blue-hover';

function regionText({ regions: [first, ...others] }: MapFilters) {
  if (!first) return '지역';
  return others.length ? `${shortRegion(first)} 외 ${others.length}` : shortRegion(first);
}

/** 필터 창에서만 고르는 항목 중 적용한 수. 지역은 옆 칩에 이름이 나와 세지 않는다. */
const appliedCount = (filters: MapFilters) =>
  [
    filters.tenures.length > 0,
    filters.statuses.length > 0,
    Boolean(areaValue(filters)),
    Boolean(priceValue(filters)),
  ].filter(Boolean).length;

/** 지도 화면의 필터 칩 세 개. 지역과 필터를 누르면 모든 필터를 담은 창이 열린다. */
export default function MapFilterBar({
  notices,
  regions,
  closedLoading,
  onClosedNeeded,
  filters,
  onChange,
  hasConditions,
  conditionsFailed,
  scroll,
  className,
}: Props) {
  const [openAt, setOpenAt] = useState<MapFilterSection | null>(null);
  const activeCount = appliedCount(filters);
  const hasRegion = filters.regions.length > 0;

  return (
    <div
      className={cn(
        'flex items-center gap-1.5',
        scroll ? '[scrollbar-width:none] flex-nowrap overflow-x-auto' : 'flex-wrap',
        className,
      )}
    >
      {conditionsFailed ? (
        <span className={cn(chipClass, plainChipClass, 'text-hub-muted cursor-default')}>
          내 조건을 불러오지 못했어요
        </span>
      ) : hasConditions ? (
        <button
          type="button"
          aria-pressed={filters.conditions}
          onClick={() => onChange({ ...filters, conditions: !filters.conditions })}
          className={cn(chipClass, filters.conditions ? onChipClass : plainChipClass)}
        >
          {filters.conditions && <Check aria-hidden="true" />}내 조건
        </button>
      ) : (
        <Link
          href={conditionsEntryPath(
            ConditionsOrigin.MAP,
            toMapSearch(filters, { notice: null, place: null }),
          )}
          className={cn(chipClass, plainChipClass)}
        >
          내 조건
        </Link>
      )}
      <button
        type="button"
        aria-haspopup="dialog"
        aria-label={hasRegion ? `지역: ${regionText(filters)}` : undefined}
        onClick={() => setOpenAt(MapFilterSection.REGION)}
        className={cn(chipClass, hasRegion ? onChipClass : plainChipClass)}
      >
        <span className="max-w-56 truncate">{regionText(filters)}</span>
        <ChevronDown aria-hidden="true" className="shrink-0 opacity-60" />
      </button>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-label={activeCount ? `필터, ${activeCount}개 적용됨` : '필터'}
        onClick={() => setOpenAt(MapFilterSection.TENURE)}
        className={cn(chipClass, activeCount > 0 ? onChipClass : plainChipClass)}
      >
        <SlidersHorizontal aria-hidden="true" />
        필터
        {activeCount > 0 && (
          <span
            aria-hidden="true"
            className="bg-hub-filter-blue grid h-[18px] min-w-[18px] place-items-center rounded-full px-1 text-[11px] text-white tabular-nums"
          >
            {activeCount}
          </span>
        )}
      </button>
      <MapFilterSheet
        notices={notices}
        regions={regions}
        closedLoading={closedLoading}
        onClosedNeeded={onClosedNeeded}
        filters={filters}
        openAt={openAt}
        onOpenChange={setOpenAt}
        onApply={onChange}
      />
    </div>
  );
}
