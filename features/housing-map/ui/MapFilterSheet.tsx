'use client';

import { X } from 'lucide-react';
import { Dialog } from 'radix-ui';
import { useEffect, useRef, useState } from 'react';

import { HousingTenure } from '@/entities/housing-notices/model/housingDetail';

import { filterMapNotices } from '../lib/filterMapNotices';
import {
  filterSectionId,
  MapFilterSection,
  PRICE_PRESETS,
  priceLabel,
  priceValue,
} from '../lib/mapFilterOptions';
import { emptyMapFilters } from '../lib/mapSearchParams';
import type { MapFilters } from '../lib/mapSearchParams';
import { MapNoticeStatus } from '../model/types';
import type { MapListNotice } from '../model/types';
import AreaFilterSection from './AreaFilterSection';
import ChoiceGrid from './ChoiceGrid';
import FilterSection from './FilterSection';
import RegionFilterSection from './RegionFilterSection';

type Props = {
  notices: MapListNotice[];
  /** 고를 수 있는 지역. 접수 종료 공고를 받기 전에도 모두 있다. */
  regions: string[];
  closedLoading: boolean;
  /** 접수 종료를 골라 그 공고가 필요해졌을 때 */
  onClosedNeeded: () => void;
  filters: MapFilters;
  /** null이면 닫혀 있다. */
  openAt: MapFilterSection | null;
  onOpenChange: (section: MapFilterSection | null) => void;
  onApply: (next: MapFilters) => void;
};

const SECTIONS = [
  { id: MapFilterSection.REGION, label: '지역' },
  { id: MapFilterSection.TENURE, label: '거래 유형' },
  { id: MapFilterSection.STATUS, label: '접수 상태' },
  { id: MapFilterSection.AREA, label: '면적' },
  { id: MapFilterSection.PRICE, label: '분양가' },
];

/** 모든 필터를 한 번에 고르는 창. 넓은 화면은 왼쪽 창, 좁은 화면은 아래 시트다. */
export default function MapFilterSheet({ openAt, onOpenChange, onApply, ...body }: Props) {
  return (
    <Dialog.Root open={openAt !== null} onOpenChange={(open) => !open && onOpenChange(null)}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-[rgb(25_31_40/0.32)]" />
        <Dialog.Content
          aria-describedby={undefined}
          className="text-hub-ink fixed inset-x-0 bottom-0 z-50 flex max-h-[88dvh] flex-col rounded-t-3xl bg-white shadow-[0_-8px_32px_rgb(25_31_40/0.16)] outline-none md:inset-y-0 md:right-auto md:left-0 md:max-h-none md:w-[min(40rem,100vw)] md:rounded-none md:shadow-[8px_0_32px_rgb(25_31_40/0.16)]"
        >
          {openAt && (
            <SheetBody
              {...body}
              initialSection={openAt}
              onApply={(next) => {
                onApply(next);
                onOpenChange(null);
              }}
            />
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

type SheetBodyProps = Omit<Props, 'openAt' | 'onOpenChange'> & {
  initialSection: MapFilterSection;
};

/** 창을 열 때마다 새로 그려서, 적용하지 않고 닫으면 고르던 값은 버린다. */
function SheetBody({
  notices,
  regions,
  closedLoading,
  onClosedNeeded,
  filters,
  initialSection,
  onApply,
}: SheetBodyProps) {
  const [draft, setDraft] = useState(filters);
  const [current, setCurrent] = useState<MapFilterSection>(initialSection);
  const scroller = useRef<HTMLDivElement>(null);
  /** 탭이나 칩으로 옮긴 뒤에는 손으로 스크롤하기 전까지 그 탭을 켜 둔다. 마지막 구역은 끝까지 올라오지 않기 때문이다. */
  const pinned = useRef(true);
  const count = filterMapNotices(notices, draft, null).length;
  const counting = closedLoading && draft.statuses.includes(MapNoticeStatus.CLOSED);

  useEffect(() => {
    scrollToSection(scroller.current, initialSection, 'instant');
  }, [initialSection]);

  function update(values: Partial<MapFilters>) {
    setDraft((previous) => ({ ...previous, ...values }));
  }

  function goTo(section: MapFilterSection) {
    setCurrent(section);
    pinned.current = true;
    scrollToSection(scroller.current, section, 'smooth');
  }

  function trackSection() {
    const box = scroller.current;
    if (!box || pinned.current) return;
    const top = box.getBoundingClientRect().top + 48;
    const passed = SECTIONS.filter(
      ({ id }) =>
        (document.getElementById(filterSectionId(id))?.getBoundingClientRect().top ?? 0) <= top,
    );
    setCurrent((passed.at(-1) ?? SECTIONS[0]).id);
  }

  return (
    <>
      <div className="flex items-center justify-between px-5 pt-4 md:px-6 md:pt-5">
        <Dialog.Title className="text-xl font-extrabold tracking-[-0.02em]">필터</Dialog.Title>
        <Dialog.Close
          aria-label="필터 닫기"
          className="text-hub-muted hover:bg-hub-filter-surface focus-visible:outline-ring -mr-2 grid size-11 cursor-pointer place-items-center rounded-xl focus-visible:outline-2"
        >
          <X aria-hidden="true" className="size-5" />
        </Dialog.Close>
      </div>
      <nav
        aria-label="필터 구역"
        className="border-hub-line flex shrink-0 [scrollbar-width:none] gap-1 overflow-x-auto border-b px-3 pt-1 md:px-4"
      >
        {SECTIONS.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            aria-current={current === id ? 'true' : undefined}
            onClick={() => goTo(id)}
            className="text-hub-muted hover:text-hub-ink aria-[current]:border-hub-accent aria-[current]:text-hub-accent focus-visible:outline-ring -mb-px min-h-12 shrink-0 cursor-pointer border-b-2 border-transparent px-3 text-[15px] font-semibold whitespace-nowrap focus-visible:outline-2 focus-visible:-outline-offset-2"
          >
            {label}
          </button>
        ))}
      </nav>

      <div
        ref={scroller}
        onScroll={trackSection}
        onWheel={() => (pinned.current = false)}
        onTouchMove={() => (pinned.current = false)}
        onKeyDown={() => (pinned.current = false)}
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain"
      >
        <RegionFilterSection
          notices={notices}
          regions={regions}
          draft={draft}
          onChange={(regions) => update({ regions })}
        />
        <FilterSection
          id={MapFilterSection.TENURE}
          title="거래 유형"
          hint="전세·월세는 임대, 분양은 분양 공고예요"
        >
          <ChoiceGrid
            columns="grid-cols-4"
            separated
            options={[
              { value: '', label: '전체' },
              { value: HousingTenure.JEONSE, label: '전세' },
              { value: HousingTenure.MONTHLY, label: '월세' },
              { value: HousingTenure.SALE, label: '분양' },
            ]}
            isPressed={(value) =>
              value ? draft.tenures.includes(value as HousingTenure) : !draft.tenures.length
            }
            onPress={(value) =>
              update({
                tenures: value
                  ? toggle(draft.tenures, value as HousingTenure)
                  : emptyMapFilters.tenures,
              })
            }
          />
        </FilterSection>
        <FilterSection
          id={MapFilterSection.STATUS}
          title="접수 상태"
          hint="고르지 않으면 접수 종료 공고는 빼요"
        >
          <ChoiceGrid
            columns="grid-cols-3"
            separated
            options={Object.values(MapNoticeStatus).map((value) => ({ value, label: value }))}
            isPressed={(value) => draft.statuses.includes(value as MapNoticeStatus)}
            onPress={(value) => {
              if (value === MapNoticeStatus.CLOSED) onClosedNeeded();
              update({ statuses: toggle(draft.statuses, value as MapNoticeStatus) });
            }}
          />
        </FilterSection>
        <AreaFilterSection draft={draft} onChange={update} />
        <FilterSection
          id={MapFilterSection.PRICE}
          title="분양가"
          hint="고르면 분양 공고만 보여요 · 주택형 하나라도 맞으면 남아요"
        >
          <ChoiceGrid
            columns="grid-cols-3 sm:grid-cols-5"
            options={rangeOptions(PRICE_PRESETS, priceValue(draft), priceLabel)}
            isPressed={(value) => value === priceValue(draft)}
            onPress={(value) => {
              const [min, max] = value.split('-');
              update({
                priceMin: min ? Number(min) : null,
                priceMax: max ? Number(max) : null,
              });
            }}
          />
        </FilterSection>
      </div>

      <div className="border-hub-line grid shrink-0 grid-cols-[1fr_2.2fr] gap-2 border-t px-5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] md:px-6">
        <button
          type="button"
          // 내 조건 칩은 창 밖에 있으니 그대로 둔다.
          onClick={() => setDraft({ ...emptyMapFilters, conditions: draft.conditions })}
          className="bg-hub-filter-surface hover:bg-hub-filter-hover focus-visible:outline-ring min-h-13 cursor-pointer rounded-[0.875rem] text-base font-bold focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          초기화
        </button>
        <button
          type="button"
          disabled={count === 0 && !counting}
          onClick={() => onApply(draft)}
          className="bg-primary enabled:hover:bg-primary-hover focus-visible:outline-ring disabled:bg-hub-soft disabled:text-hub-muted min-h-13 cursor-pointer rounded-[0.875rem] text-base font-bold text-white focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-default"
        >
          <span aria-live="polite">
            {counting ? (
              '공고 수를 세는 중이에요'
            ) : count ? (
              <>
                공고 <span className="tabular-nums">{count}</span>건 보기
              </>
            ) : (
              '조건에 맞는 공고가 없어요'
            )}
          </span>
        </button>
      </div>
    </>
  );
}

function scrollToSection(
  box: HTMLElement | null,
  section: MapFilterSection,
  behavior: ScrollBehavior,
) {
  const target = document.getElementById(filterSectionId(section));
  if (!box || !target) return;
  const top = target.getBoundingClientRect().top - box.getBoundingClientRect().top;
  box.scrollTo({ top: box.scrollTop + top, behavior });
}

function toggle<T>(list: T[], value: T) {
  return list.includes(value) ? list.filter((item) => item !== value) : [...list, value];
}

/** '전체' + 구간들. 주소로 들어온 다른 구간도 무엇으로 걸렀는지 보이게 앞에 넣는다. */
function rangeOptions(
  presets: { value: string; label: string }[],
  current: string,
  label: (value: string) => string,
) {
  const known = !current || presets.some(({ value }) => value === current);
  return [
    { value: '', label: '전체' },
    ...(known ? [] : [{ value: current, label: label(current) }]),
    ...presets,
  ];
}
