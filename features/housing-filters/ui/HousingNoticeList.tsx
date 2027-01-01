'use client';

import { ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Switch } from 'radix-ui';
import { type ReactNode, useState } from 'react';

import { ConditionsOrigin } from '@/features/household-profiles/lib/conditionsOrigin';
import ConditionsInvite from '@/features/household-profiles/ui/ConditionsInvite';

import { formatHousingLocations } from '@/entities/housing-notices/lib/formatHousingLocations';
import { housingKindGroup } from '@/entities/housing-notices/lib/housingKindGroup';
import { ApplicationStatus } from '@/entities/housing-notices/model/applicationStatus';
import { HousingTarget } from '@/entities/housing-notices/model/housingDetail';
import { AssessmentStatus } from '@/entities/housing-notices/model/housingNotice';
import type { HousingNoticeSummary } from '@/entities/housing-notices/model/housingNotice';
import { MyhomeKind } from '@/entities/housing-notices/model/types';

import { AdPlacement, LIST_AD_AFTER, LIST_AD_MIN_RESULTS } from '@/shared/lib/adPlacements';
import { cn } from '@/shared/lib/cn';
import AdSlot from '@/shared/ui/AdSlot';
import Badge from '@/shared/ui/Badge';
import Button from '@/shared/ui/Button';
import FilterResetButton from '@/shared/ui/FilterResetButton';
import SearchForm from '@/shared/ui/SearchForm';
import SectionCard from '@/shared/ui/SectionCard';
import Select, { SelectItem } from '@/shared/ui/Select';

import { assessmentReasons } from '../lib/assessmentReasons';
import { filterHousingNotices } from '../lib/filterHousingNotices';
import {
  CONDITIONS_ON,
  housingConditionPath,
  housingRegions,
  housingSearchParams,
  HousingSort,
  housingStatuses,
  rentalKinds,
  rentalTenures,
} from '../lib/housingSearchParams';
import type { HousingViewKey } from '../lib/housingSearchParams';
import RegionFilter from './RegionFilter';

type Props = {
  notices: HousingNoticeSummary[];
  /** 저장한 조건으로 판정한 결과가 공고에 붙어 있는지 */
  hasConditions: boolean;
  conditionsFailed: boolean;
  /** 공고 slug별로 줄 끝에 붙일 동작(저장 버튼 등). 없으면 자리를 두지 않는다. */
  actions?: Record<string, ReactNode>;
};

const koreanDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' });
const formatDate = (value: number) => koreanDate.format(value).replaceAll('-', '. ');

/** '내 조건에 맞는 공고만' 한 줄: 필터 칩과 같은 면, 켜지면 연파랑 */
const CONDITION_ROW =
  'flex min-h-12 w-full items-center justify-between gap-3 rounded-xl pr-3 text-[0.9375rem] font-semibold motion-safe:transition-colors lg:w-fit lg:gap-6';
const CONDITION_HINT =
  'text-hub-muted hover:text-hub-ink inline-flex min-h-11 shrink-0 items-center gap-0.5 text-sm font-medium';
/** 스위치. 켜지면 토스 파랑, 꺼지면 입력 테두리색 */
const CONDITION_SWITCH =
  'bg-hub-control data-[state=checked]:bg-primary focus-visible:outline-ring relative inline-flex h-6 w-10 shrink-0 cursor-pointer items-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 motion-safe:transition-colors';
const CONDITION_THUMB =
  'block size-5 translate-x-0.5 rounded-full bg-white shadow-[0_1px_2px_rgb(0_0_0/0.2)] data-[state=checked]:translate-x-[1.125rem] motion-safe:transition-transform motion-safe:duration-150 motion-safe:ease-out';

export default function HousingNoticeList({
  notices,
  hasConditions,
  conditionsFailed,
  actions,
}: Props) {
  const router = useRouter();
  const view = housingSearchParams(useSearchParams());
  const [showIneligible, setShowIneligible] = useState(false);
  const useMyConditions = hasConditions && view.get('conditions') === CONDITIONS_ON;

  function replaceView(next: URLSearchParams) {
    router.replace(next.size ? `/housing?${next}` : '/housing', { scroll: false });
  }

  function changeView(key: HousingViewKey, value: string) {
    const next = new URLSearchParams(view);
    if (value) next.set(key, value);
    else next.delete(key);
    replaceView(next);
  }

  function resetFilters() {
    const next = new URLSearchParams(view);
    for (const key of filterKeys) next.delete(key);
    replaceView(next);
  }

  const targets = Object.values(HousingTarget).filter((target) =>
    notices.some(({ targetGroups }) => targetGroups.includes(target)),
  );
  const noticeKinds = notices.map(housingKindGroup);
  const kinds = rentalKinds.filter((kind) => noticeKinds.some((own) => own === kind));
  const fields: { key: HousingViewKey; label: string; options: string[] }[] = [
    { key: 'type', label: '주택 유형', options: kinds },
    { key: 'tenure', label: '거래 형태', options: rentalTenures },
    { key: 'target', label: '대상', options: targets },
    { key: 'status', label: '접수 상태', options: housingStatuses },
  ];
  const filterKeys = ['q', 'region', ...fields.map(({ key }) => key)];

  const filters = {
    query: view.get('q') ?? '',
    regions: housingRegions(view),
    type: view.get('type') ?? '',
    tenure: view.get('tenure') ?? '',
    target: view.get('target') ?? '',
    status: view.get('status') ?? '',
    sort: view.get('sort') ?? HousingSort.LATEST,
  };
  const narrowed = filterHousingNotices(notices, { ...filters, hideIneligible: useMyConditions });
  const visible = showIneligible
    ? filterHousingNotices(notices, { ...filters, hideIneligible: false }).visible
    : narrowed.visible;
  const filtered = filterKeys.some((key) => view.has(key));
  const showAd = visible.length >= LIST_AD_MIN_RESULTS;
  const adIndex = showAd ? LIST_AD_AFTER : visible.length;
  const rows = visible.map((notice) => (
    <li
      key={notice.slug}
      className={cn(
        'hub-row',
        actions && 'grid grid-cols-[minmax(0,1fr)_auto] items-start lg:items-center',
      )}
    >
      <Link
        href={`/housing/${notice.slug}${view.size ? `?${view}` : ''}`}
        prefetch={false}
        className="grid min-w-0 items-start gap-2 py-4 focus-visible:-outline-offset-2 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-x-5"
      >
        <NoticeOverview notice={notice} />
        {useMyConditions && <NoticeAssessment notice={notice} />}
      </Link>
      {actions && <div className="pl-1 max-lg:mt-1 max-sm:-mr-3">{actions[notice.slug]}</div>}
    </li>
  ));

  return (
    <div className="hub-catalog">
      <div className="hub-card grid gap-3 p-4 sm:gap-4 sm:px-8 sm:py-6">
        <SearchForm
          destinations={[
            { href: '/housing', title: '주택 공고 검색', label: '공고명, 지역, 공급기관 검색' },
          ]}
          query={filters.query}
          appearance="soft"
        />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <RegionFilter
              notices={notices}
              candidates={
                filterHousingNotices(notices, {
                  ...filters,
                  regions: [],
                  hideIneligible: useMyConditions && !showIneligible,
                }).visible
              }
              regions={filters.regions}
              onApply={(regions) => changeView('region', regions.join(','))}
            />
            {fields.map(({ key, label, options }) => {
              // 목록에서 사라진 값으로 열어도 무엇으로 걸렀는지 보이게 한다.
              const value = view.get(key) ?? '';
              const choices = !value || options.includes(value) ? options : [value, ...options];
              return (
                <Select
                  key={key}
                  aria-label={label}
                  appearance="filter"
                  highlighted={Boolean(value)}
                  value={value}
                  onValueChange={(next) => changeView(key, next)}
                >
                  <SelectItem value="">{label}</SelectItem>
                  {choices.map((option) => (
                    <SelectItem key={option} value={option}>
                      {option}
                    </SelectItem>
                  ))}
                </Select>
              );
            })}
            {filtered && (
              // 좁은 화면에서는 혼자 한 줄을 차지하지 않게 아래 줄에 둔다.
              <FilterResetButton onClick={resetFilters} className="max-sm:hidden" />
            )}
          </div>
          <div id="my-conditions" className="scroll-mt-4 max-lg:w-full">
            {conditionsFailed ? (
              <p role="status" className="text-hub-muted text-sm">
                저장한 내 조건을 불러오지 못했어요. 새로고침해 주세요.
              </p>
            ) : hasConditions ? (
              <div
                className={cn(
                  CONDITION_ROW,
                  useMyConditions ? 'bg-hub-filter-blue-surface' : 'bg-hub-filter-surface',
                )}
              >
                <label className="flex min-h-12 flex-1 cursor-pointer items-center gap-2.5 pl-3">
                  <Switch.Root
                    checked={useMyConditions}
                    onCheckedChange={(checked) =>
                      changeView('conditions', checked ? CONDITIONS_ON : '')
                    }
                    className={CONDITION_SWITCH}
                  >
                    <Switch.Thumb className={CONDITION_THUMB} />
                  </Switch.Root>
                  <span className={cn(useMyConditions && 'text-hub-filter-blue')}>
                    내 조건에 맞는 공고만
                  </span>
                </label>
                <Link href={housingConditionPath(view)} className={CONDITION_HINT}>
                  조건 수정
                  <ChevronRight aria-hidden="true" className="size-4" />
                </Link>
              </div>
            ) : (
              // 조건이 없으면 켤 수 없으니 한 줄 전체가 조건 입력으로 가는 링크다. 로그인하지 않아도 입력한다.
              <Link
                href={housingConditionPath(view)}
                className={cn(
                  CONDITION_ROW,
                  'bg-hub-filter-surface hover:bg-hub-filter-hover group',
                )}
              >
                <span className="flex min-h-12 flex-1 items-center gap-2.5 pl-3">
                  <span aria-hidden="true" className={CONDITION_SWITCH}>
                    <span className={CONDITION_THUMB} />
                  </span>
                  내 조건에 맞는 공고만
                </span>
                <span className={cn(CONDITION_HINT, 'group-hover:text-hub-ink')}>
                  조건 입력
                  <ChevronRight aria-hidden="true" className="size-4" />
                </span>
              </Link>
            )}
            {filtered && <FilterResetButton onClick={resetFilters} className="ml-auto sm:hidden" />}
          </div>
        </div>
      </div>
      {!hasConditions && !conditionsFailed && (
        <ConditionsInvite
          continuePath={housingConditionPath(view)}
          noticeRegions={notices.map((notice) => notice.regions)}
          origin={ConditionsOrigin.HOUSING}
        />
      )}
      <SectionCard
        id="notices-heading"
        title="공고 목록"
        count={visible.length}
        unit="건"
        action={
          <Select
            aria-label="공고 정렬"
            appearance="custom"
            className="text-hub-muted hover:bg-hub-filter-surface min-h-11 shrink-0 rounded-[0.625rem] px-2 text-sm font-semibold max-sm:-mr-2 [&_svg]:size-3"
            value={filters.sort}
            onValueChange={(value) => changeView('sort', value === HousingSort.LATEST ? '' : value)}
          >
            <SelectItem value={HousingSort.LATEST}>최신순</SelectItem>
            <SelectItem value={HousingSort.DEADLINE}>마감임박순</SelectItem>
          </Select>
        }
      >
        {useMyConditions && (
          <div className="text-hub-subtle mb-1 flex flex-wrap items-center gap-x-4 text-sm sm:px-5">
            <p>저장한 조건으로 미리 확인한 결과예요. 최종 자격은 공급기관이 판단해요.</p>
            {narrowed.hidden > 0 && (
              <p className="flex flex-wrap items-center gap-x-2">
                부적합 공고 {narrowed.hidden}건을 {showIneligible ? '함께 보고 있어요' : '숨겼어요'}
                <Button
                  type="button"
                  className="text-hub-accent min-h-11 cursor-pointer font-semibold underline underline-offset-4"
                  onClick={() => setShowIneligible(!showIneligible)}
                >
                  {showIneligible ? '숨기기' : '펼치기'}
                </Button>
              </p>
            )}
          </div>
        )}
        {visible.length === 0 && (
          <div
            className="grid justify-items-center gap-3 px-4 py-12 text-center text-sm"
            role="status"
          >
            <p className="font-semibold">
              {notices.length
                ? '조건에 맞는 공고가 없어요.'
                : '지금 접수 중이거나 예정인 임대 공고가 없어요.'}
            </p>
            {filtered && (
              <Button
                type="button"
                variant="secondary"
                className="min-h-11 cursor-pointer rounded-xl px-4 font-semibold"
                onClick={resetFilters}
              >
                필터 초기화
              </Button>
            )}
          </div>
        )}
        <ul className="hub-results empty:hidden">{rows.slice(0, adIndex)}</ul>
        {/* 필터를 바꿔도 광고를 다시 요청하지 않게, 결과가 적을 때는 빼지 않고 숨긴다. */}
        <AdSlot
          placement={AdPlacement.LIST}
          className={cn('border-hub-line border-t py-4', !showAd && 'hidden')}
        />
        <ul className="hub-results empty:hidden">{rows.slice(adIndex)}</ul>
      </SectionCard>
    </div>
  );
}

type NoticeProps = { notice: HousingNoticeSummary };

function NoticeOverview({ notice }: NoticeProps) {
  const { summary: location } = formatHousingLocations(notice.regions);
  const period = [
    notice.opensAt !== null && `${formatDate(notice.opensAt)} 시작`,
    notice.closesAt !== null && `${formatDate(notice.closesAt)} 마감`,
  ].filter(Boolean);
  return (
    <>
      <div className="grid min-w-0 gap-1">
        <h3 className="hub-result-title">
          {notice.title}
          {notice.isNew && <NewBadge />}
        </h3>
        <p className="text-hub-subtle text-sm">
          {[
            notice.supplier,
            location,
            notice.supplyType || (notice.kind === MyhomeKind.RENT ? '공공임대' : '공공분양'),
            notice.tenure,
          ]
            .filter(Boolean)
            .join(' · ')}
        </p>
      </div>
      <div className="text-hub-muted flex flex-wrap items-center gap-x-2 gap-y-1.5 text-sm tabular-nums lg:col-start-2 lg:row-span-2 lg:grid lg:justify-items-start lg:self-center">
        <Badge tone={notice.applicationStatus === ApplicationStatus.OPEN ? 'blue' : 'neutral'}>
          {notice.applicationStatus}
        </Badge>
        {period.length ? (
          <span>{period.join(' · ')}</span>
        ) : (
          notice.announceDate && <span>공고일 {notice.announceDate.replaceAll('-', '. ')}</span>
        )}
      </div>
    </>
  );
}

function NewBadge() {
  return (
    <Badge tone="new" className="relative -top-px ml-1.5 inline-block align-middle">
      NEW
    </Badge>
  );
}

function NoticeAssessment({ notice: { assessment } }: NoticeProps) {
  if (!assessment) return null;
  return (
    <div className="text-hub-muted flex flex-wrap items-baseline gap-x-2 gap-y-1 text-sm lg:col-start-1 lg:row-start-2">
      <Badge tone={assessment.status === AssessmentStatus.ELIGIBLE ? 'blue' : 'neutral'}>
        {assessment.status}
      </Badge>
      <span className="line-clamp-2 min-w-0 flex-1">
        {assessment.items.length
          ? assessmentReasons(assessment).join(' · ')
          : '상세가 정리되면 비교할 수 있어요.'}
      </span>
    </div>
  );
}
