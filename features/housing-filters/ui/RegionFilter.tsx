'use client';

import { ChevronDown, X } from 'lucide-react';
import { Dialog, Popover } from 'radix-ui';
import { useState } from 'react';

import type { HousingNoticeSummary } from '@/entities/housing-notices/model/housingNotice';

import { cn } from '@/shared/lib/cn';
import { compareProvince } from '@/shared/lib/geo/compareProvince';
import { shortRegion } from '@/shared/lib/geo/shortRegion';
import { toggleRegion } from '@/shared/lib/geo/toggleRegion';
import { useMediaQuery } from '@/shared/lib/useMediaQuery';
import Button from '@/shared/ui/Button';

import { inRegions } from '../lib/filterHousingNotices';

type Props = {
  /** 고를 수 있는 지역을 만드는 전체 공고 */
  notices: HousingNoticeSummary[];
  /** 지역 말고 다른 필터에 맞는 공고. 건수를 세는 데 쓴다. */
  candidates: HousingNoticeSummary[];
  /** '시도' 또는 '시도|시군구' */
  regions: string[];
  onApply: (regions: string[]) => void;
};

const TITLE = '지역';

/** 지역 버튼과 고르는 창. 넓은 화면은 버튼 아래 창, 좁은 화면은 아래 시트다. */
export default function RegionFilter({ notices, candidates, regions, onApply }: Props) {
  const [open, setOpen] = useState(false);
  const wide = useMediaQuery('(min-width: 640px)');
  const [first, ...others] = regions;
  const text = first ? shortRegion(first) + (others.length ? ` 외 ${others.length}` : '') : TITLE;

  const trigger = (
    <Button
      type="button"
      aria-label={first ? `${TITLE}: ${text}` : TITLE}
      className={cn(
        'bg-hub-filter-surface hover:bg-hub-filter-hover inline-flex min-h-11 max-w-full cursor-pointer items-center gap-1 rounded-[0.625rem] px-3 text-sm font-semibold sm:gap-2 sm:px-3.5',
        first && 'bg-hub-filter-blue-surface text-hub-filter-blue hover:bg-hub-filter-blue-hover',
      )}
    >
      <span className="min-w-0 truncate">{text}</span>
      <ChevronDown aria-hidden="true" className="size-3 shrink-0 opacity-60" />
    </Button>
  );
  // 열 때마다 새로 그려서, 적용하지 않고 닫으면 고르던 값은 버린다.
  const picker = (
    <RegionPicker
      notices={notices}
      candidates={candidates}
      initial={regions}
      onClose={() => setOpen(false)}
      onApply={(next) => {
        onApply(next);
        setOpen(false);
      }}
    />
  );

  if (wide) {
    return (
      <Popover.Root open={open} onOpenChange={setOpen}>
        <Popover.Trigger asChild>{trigger}</Popover.Trigger>
        <Popover.Portal>
          <Popover.Content
            align="start"
            sideOffset={8}
            collisionPadding={8}
            aria-label={TITLE}
            className="border-hub-line text-hub-ink z-50 flex h-[min(32.5rem,var(--radix-popover-content-available-height))] w-[min(37.5rem,var(--radix-popover-content-available-width))] flex-col overflow-hidden rounded-2xl border bg-white shadow-[0_8px_24px_rgb(25_31_40/0.1)] outline-none"
          >
            {picker}
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
    );
  }
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>{trigger}</Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-[rgb(25_31_40/0.32)]" />
        <Dialog.Content
          aria-describedby={undefined}
          className="text-hub-ink fixed inset-x-0 bottom-0 z-50 flex h-[83dvh] flex-col overflow-hidden rounded-t-3xl bg-white shadow-[0_-8px_32px_rgb(25_31_40/0.16)] outline-none"
        >
          <Dialog.Title className="sr-only">{TITLE}</Dialog.Title>
          {picker}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

type RegionPickerProps = Pick<Props, 'notices' | 'candidates' | 'onApply'> & {
  initial: string[];
  onClose: () => void;
};

/** 왼쪽에서 시·도, 오른쪽에서 시·군·구를 고른다. */
function RegionPicker({ notices, candidates, initial, onClose, onApply }: RegionPickerProps) {
  const [draft, setDraft] = useState(initial);
  // 고른 값이 지금 공고에 없어도 무엇으로 걸렀는지 보이게 한다.
  const known = [...new Set([...notices.flatMap((notice) => notice.regions), ...initial])];
  const provinces = [...new Set(known.map((region) => region.split('|')[0]))].sort(compareProvince);
  const [active, setActive] = useState(initial[0]?.split('|')[0] ?? provinces[0] ?? '');
  const districts = known
    .filter((region) => region.startsWith(`${active}|`))
    .sort((a, b) => a.localeCompare(b, 'ko'));
  const countIn = (selected: string[]) =>
    candidates.filter((notice) => inRegions(notice.regions, selected)).length;
  const count = countIn(draft);
  const options = [
    ...(active ? [{ value: active, label: `${shortRegion(active)} 전체` }] : []),
    ...districts.map((value) => ({ value, label: value.split('|')[1] })),
  ];

  return (
    <>
      <div className="flex shrink-0 items-center justify-between pt-3 pr-3 pb-2 pl-5 sm:py-1">
        <p aria-hidden="true" className="text-xl font-extrabold tracking-[-0.02em]">
          {TITLE}
        </p>
        <Button
          type="button"
          aria-label="지역 창 닫기"
          onClick={onClose}
          className="text-hub-muted hover:bg-hub-filter-surface grid size-11 cursor-pointer place-items-center rounded-xl"
        >
          <X aria-hidden="true" className="size-5" />
        </Button>
      </div>
      <div className="border-hub-line grid min-h-0 flex-1 grid-cols-[8.5rem_minmax(0,1fr)] grid-rows-[minmax(0,1fr)] border-y sm:grid-cols-[10.5rem_minmax(0,1fr)]">
        <div
          role="group"
          aria-label="시·도"
          className="bg-hub-row-hover overflow-y-auto overscroll-contain"
        >
          {provinces.map((province) => {
            const picked = draft.some((region) => region.split('|')[0] === province);
            return (
              <Button
                key={province}
                type="button"
                aria-pressed={province === active}
                onClick={() => setActive(province)}
                className="text-hub-muted aria-pressed:text-hub-ink flex min-h-12 w-full cursor-pointer items-center justify-between gap-2 pr-3 pl-5 text-left text-[0.9375rem] font-medium focus-visible:-outline-offset-2 aria-pressed:bg-white aria-pressed:font-bold"
              >
                <span className="flex items-center gap-1.5">
                  {shortRegion(province)}
                  {picked && (
                    <>
                      <span
                        aria-hidden="true"
                        className="bg-hub-accent size-1.5 shrink-0 rounded-full"
                      />
                      <span className="sr-only">고른 지역 있음</span>
                    </>
                  )}
                </span>
                <span className="text-hub-muted text-[0.8125rem] font-medium tabular-nums">
                  {countIn([province])}
                  <span className="sr-only">건</span>
                </span>
              </Button>
            );
          })}
        </div>
        <div
          key={active}
          role="group"
          aria-label={`${shortRegion(active)} 시·군·구`}
          className="overflow-y-auto overscroll-contain p-3"
        >
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {options.map(({ value, label }) => (
              <Button
                key={value}
                type="button"
                aria-pressed={draft.includes(value)}
                onClick={() => setDraft(toggleRegion(draft, value))}
                className="border-hub-line hover:bg-hub-row-hover aria-pressed:border-hub-accent aria-pressed:bg-hub-filter-blue-surface aria-pressed:text-hub-filter-blue min-h-12 cursor-pointer rounded-[0.625rem] border px-1 text-sm font-medium break-keep first:col-span-full aria-pressed:font-bold"
              >
                {label}
              </Button>
            ))}
          </div>
        </div>
      </div>
      {/* 넓은 화면은 창이 낮아질 수 있어 고른 지역과 버튼을 한 줄에 둔다. */}
      <div className="shrink-0 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:flex sm:items-center sm:gap-3 sm:px-5 sm:py-3">
        {draft.length ? (
          <ul
            aria-label="고른 지역"
            className="flex min-w-0 flex-1 gap-2 overflow-x-auto px-5 pt-3 max-sm:[scrollbar-width:none] sm:p-0"
          >
            {draft.map((region) => {
              const label = shortRegion(region) + (region.includes('|') ? '' : ' 전체');
              return (
                <li key={region} className="shrink-0">
                  <Button
                    type="button"
                    aria-label={`${label} 빼기`}
                    onClick={() => setDraft(toggleRegion(draft, region))}
                    className="bg-hub-filter-blue-surface text-hub-filter-blue hover:bg-hub-filter-blue-hover inline-flex min-h-11 cursor-pointer items-center gap-1 rounded-full pr-3 pl-3.5 text-sm font-semibold focus-visible:-outline-offset-2"
                  >
                    {label}
                    <X aria-hidden="true" className="size-3.5" />
                  </Button>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="text-hub-muted flex min-h-14 flex-1 items-center px-5 pt-3 text-sm sm:min-h-11 sm:p-0">
            고르지 않으면 모든 지역을 보여줘요
          </p>
        )}
        <div className="grid shrink-0 grid-cols-[1fr_2.2fr] gap-2 px-5 pt-3 sm:grid-cols-[auto_auto] sm:p-0">
          <Button
            type="button"
            variant="secondary"
            onClick={() => setDraft([])}
            className="min-h-13 cursor-pointer rounded-[0.875rem] text-base font-bold sm:min-h-11 sm:px-4 sm:text-[0.9375rem]"
          >
            초기화
          </Button>
          <Button
            type="button"
            // 지역을 비우는 것은 다른 필터 때문에 0건이어도 적용할 수 있어야 한다.
            disabled={count === 0 && draft.length > 0}
            onClick={() => onApply(draft)}
            className="bg-primary enabled:hover:bg-primary-hover disabled:bg-hub-soft disabled:text-hub-muted min-h-13 cursor-pointer rounded-[0.875rem] text-base font-bold text-white disabled:cursor-default sm:min-h-11 sm:px-4 sm:text-[0.9375rem]"
          >
            <span aria-live="polite" className="tabular-nums">
              {count || !draft.length ? `공고 ${count}건 보기` : '조건에 맞는 공고가 없어요'}
            </span>
          </Button>
        </div>
      </div>
    </>
  );
}
