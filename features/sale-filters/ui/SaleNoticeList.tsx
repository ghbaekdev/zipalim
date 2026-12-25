'use client';

import { Check } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';

import { formatManwon } from '@/entities/sale-notices/lib/formatSale';
import { saleItemKey } from '@/entities/sale-notices/lib/saleSaveKey';
import { SaleStatus } from '@/entities/sale-notices/model/types';
import type { SaleListItem } from '@/entities/sale-notices/model/types';

import { AdPlacement, LIST_AD_AFTER, LIST_AD_MIN_RESULTS } from '@/shared/lib/adPlacements';
import { cn } from '@/shared/lib/cn';
import AdSlot from '@/shared/ui/AdSlot';
import Badge from '@/shared/ui/Badge';
import Button from '@/shared/ui/Button';
import FilterResetButton from '@/shared/ui/FilterResetButton';
import SearchForm from '@/shared/ui/SearchForm';
import SectionCard from '@/shared/ui/SectionCard';
import Select, { SelectItem } from '@/shared/ui/Select';

import { filterSales } from '../lib/filterSales';
import {
  NEWLYWED_ON,
  saleKinds,
  saleProvinces,
  saleSearchParams,
  SaleSort,
  saleStatuses,
} from '../lib/saleSearchParams';
import type { SaleViewKey } from '../lib/saleSearchParams';

type Props = { sales: SaleListItem[] };

const PATH = '/housing/sales';

const fields: { key: SaleViewKey; label: string; all: string; options: string[] }[] = [
  { key: 'region', label: '지역', all: '지역', options: saleProvinces },
  { key: 'kind', label: '유형', all: '유형', options: saleKinds },
  { key: 'status', label: '접수 상태', all: '접수 예정·접수 중', options: saleStatuses },
];

export default function SaleNoticeList({ sales }: Props) {
  const router = useRouter();
  const view = saleSearchParams(useSearchParams());
  const filters = {
    query: view.get('q') ?? '',
    region: view.get('region') ?? '',
    kind: view.get('kind') ?? '',
    status: view.get('status') ?? '',
    newlywedOnly: view.get('newlywed') === NEWLYWED_ON,
    sort: view.get('sort') ?? SaleSort.LATEST,
  };
  const visible = filterSales(sales, filters);
  const filtered = [...view.keys()].some((key) => key !== 'sort');

  function replaceView(next: URLSearchParams) {
    router.replace(next.size ? `${PATH}?${next}` : PATH, { scroll: false });
  }

  function changeView(key: SaleViewKey, value: string) {
    const next = new URLSearchParams(view);
    if (value) next.set(key, value);
    else next.delete(key);
    replaceView(next);
  }

  function resetFilters() {
    const sort = view.get('sort');
    replaceView(new URLSearchParams(sort ? { sort } : {}));
  }
  const showAd = visible.length >= LIST_AD_MIN_RESULTS;
  const adIndex = showAd ? LIST_AD_AFTER : visible.length;
  const rows = visible.map((sale) => (
    <li key={saleItemKey(sale.source)} className="hub-row">
      <Link
        href={`${sale.href}${view.size ? `?${view}` : ''}`}
        prefetch={false}
        className="grid min-w-0 items-start gap-2 py-4 focus-visible:-outline-offset-2 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-x-5"
      >
        <SaleOverview sale={sale} />
      </Link>
    </li>
  ));

  return (
    <div className="hub-catalog">
      <div className="hub-card grid gap-3 p-4 sm:gap-4 sm:px-8 sm:py-6">
        <SearchForm
          destinations={[{ href: PATH, title: '분양 공고 검색', label: '공고명, 지역 검색' }]}
          query={filters.query}
          appearance="soft"
        />
        <div className="flex flex-wrap items-center gap-2">
          {fields.map(({ key, label, all, options }) => (
            <Select
              key={key}
              aria-label={label}
              appearance="filter"
              highlighted={view.has(key)}
              value={view.get(key) ?? ''}
              onValueChange={(next) => changeView(key, next)}
            >
              <SelectItem value="">{all}</SelectItem>
              {options.map((option) => (
                <SelectItem key={option} value={option}>
                  {option}
                </SelectItem>
              ))}
            </Select>
          ))}
          <Button
            type="button"
            aria-pressed={filters.newlywedOnly}
            onClick={() => changeView('newlywed', filters.newlywedOnly ? '' : NEWLYWED_ON)}
            className="bg-hub-filter-surface hover:bg-hub-filter-hover aria-pressed:bg-hub-filter-blue-surface aria-pressed:text-hub-filter-blue aria-pressed:hover:bg-hub-filter-blue-hover inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-[0.625rem] px-3 text-sm font-semibold sm:px-3.5"
          >
            {filters.newlywedOnly && (
              <Check aria-hidden="true" strokeWidth={3} className="size-3.5" />
            )}
            신혼 물량 있는 공고만
          </Button>
          {filtered && <FilterResetButton onClick={resetFilters} />}
        </div>
      </div>
      <SectionCard
        id="sales-heading"
        title="공고 목록"
        count={visible.length}
        unit="건"
        action={
          <Select
            aria-label="공고 정렬"
            appearance="custom"
            className="text-hub-muted hover:bg-hub-filter-surface min-h-11 shrink-0 rounded-[0.625rem] px-2 text-sm font-semibold max-sm:-mr-2 [&_svg]:size-3"
            value={filters.sort}
            onValueChange={(value) => changeView('sort', value === SaleSort.LATEST ? '' : value)}
          >
            <SelectItem value={SaleSort.LATEST}>최신순</SelectItem>
            <SelectItem value={SaleSort.DEADLINE}>
              {filters.status === SaleStatus.CLOSED ? '최근마감순' : '마감임박순'}
            </SelectItem>
          </Select>
        }
      >
        {visible.length === 0 && (
          <div
            className="grid justify-items-center gap-3 px-4 py-12 text-center text-sm"
            role="status"
          >
            <p className="font-semibold">
              {filtered
                ? '조건에 맞는 공고가 없어요.'
                : '지금 접수 중이거나 예정인 분양 공고가 없어요.'}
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

type SaleOverviewProps = { sale: SaleListItem };

function SaleOverview({ sale }: SaleOverviewProps) {
  return (
    <>
      <div className="grid min-w-0 gap-1">
        <h3 className="hub-result-title">
          {sale.title}
          {sale.isNew && (
            <Badge tone="new" className="relative -top-px ml-1.5 inline-block align-middle">
              NEW
            </Badge>
          )}
        </h3>
        <p className="text-hub-subtle text-sm tabular-nums">
          {[
            sale.kind,
            sale.location,
            sale.totalUnits !== null && `${sale.totalUnits.toLocaleString('ko-KR')}세대`,
            sale.minPriceManwon !== null && `${formatManwon(sale.minPriceManwon)}~`,
          ]
            .filter(Boolean)
            .join(' · ')}
        </p>
        {sale.newlywed && <p className="text-sm tabular-nums">{sale.newlywed}</p>}
        {sale.marks.length > 0 && (
          <p className="mt-1 flex flex-wrap gap-1.5">
            {sale.marks.map((mark) => (
              <Badge key={mark} tone="blue">
                {mark}
              </Badge>
            ))}
          </p>
        )}
      </div>
      <div className="text-hub-muted flex flex-wrap items-center gap-x-2 gap-y-1.5 text-sm tabular-nums lg:self-center">
        <span className="flex lg:w-full">
          <Badge tone={sale.status === SaleStatus.OPEN && !sale.nextOpening ? 'blue' : 'neutral'}>
            {sale.nextOpening ?? sale.status}
          </Badge>
        </span>
        {sale.schedule.map((text) => (
          <span key={text}>{text}</span>
        ))}
      </div>
    </>
  );
}
