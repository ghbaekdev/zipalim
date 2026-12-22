'use client';

import { formatKrw } from '@/entities/housing-notices/lib/formatHousingFacts';

import Button from '@/shared/ui/Button';
import DetailCard from '@/shared/ui/DetailCard';

import type { FinderHome, PriceBasis } from '../model/homeFinder';
import { HOME_FINDER_SECTION, PRICE_RULES } from '../model/homeFinder';
import { useHomeFinder } from '../model/useHomeFinder';
import BudgetField from './BudgetField';
import ChipGroup from './ChipGroup';
import CollapsedChoices from './CollapsedChoices';
import HomeList from './HomeList';
import PriceChart from './PriceChart';

type Props = {
  /** 기준 금액을 아는 집이 하나 이상 있다. */
  homes: FinderHome[];
  basis: PriceBasis;
  /** 고른 집을 전환 계산기에서 연다. 계산기가 없는 공고면 비운다. */
  onConvert?: (home: FinderHome) => void;
};

export default function HomeFinderCard({ homes, basis, onConvert }: Props) {
  const finder = useHomeFinder(homes, basis);
  const { filters, found, raise, areas } = finder;
  const rule = PRICE_RULES[basis];

  return (
    <DetailCard {...HOME_FINDER_SECTION}>
      <p className="text-hub-muted mt-1 text-[0.9375rem]">
        이 공고의 집 {homes.length.toLocaleString('ko-KR')}개 중에서 골라 드려요.
      </p>
      <div className="mt-5 grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:items-start lg:gap-8">
        <div className="grid min-w-0 gap-5">
          <div className="grid gap-2">
            <BudgetField
              basis={basis}
              value={finder.text}
              invalid={finder.invalid}
              onChange={finder.changeText}
            />
            <PriceChart
              label={`${rule.name}별 집 수 그래프. 지금 예산 안에 ${found}개`}
              axis={finder.axis}
              bars={finder.bars}
            />
            <ChipGroup
              label={`${rule.name} 빠른 선택`}
              options={[
                { value: null, label: '전체' },
                ...finder.quick.map((value) => ({ value, label: formatKrw(value) })),
              ]}
              isSelected={(value) => !finder.invalid && value === filters.maxKrw}
              onSelect={finder.changeBudget}
            />
            {raise && (
              <button
                type="button"
                onClick={() => finder.changeBudget(raise.maxKrw)}
                className="bg-hub-filter-blue-surface hover:bg-hub-filter-blue-hover focus-visible:outline-ring flex min-h-12 cursor-pointer items-center justify-between gap-3 rounded-xl px-3.5 text-left text-[0.9375rem] focus-visible:outline-2 focus-visible:outline-offset-2 motion-safe:transition-colors"
              >
                <span>{rule.raise.label} 더 올리면</span>
                <strong className="text-hub-filter-blue shrink-0">{raise.added}개 더 보여요</strong>
              </button>
            )}
          </div>
          {areas.length > 0 && (
            <div className="grid gap-2">
              <p className="text-[0.9375rem] font-semibold">전용면적</p>
              <ChipGroup
                label="전용면적"
                options={[
                  { value: null, label: '전체' },
                  ...areas.map(({ id, label }) => ({ value: id, label })),
                ]}
                isSelected={(value) => value === (filters.area?.id ?? null)}
                onSelect={finder.changeArea}
              />
            </div>
          )}
          <CollapsedChoices
            label="지역"
            options={finder.regionOptions}
            selected={filters.regions}
            onToggle={finder.toggleRegion}
          />
          <CollapsedChoices
            label="공급 유형"
            options={finder.supplyOptions}
            selected={filters.supplies}
            onToggle={finder.toggleSupply}
          />
        </div>
        <div className="grid min-w-0 gap-3">
          <div className="flex items-center justify-between gap-3">
            <p aria-live="polite" className="text-lg font-bold">
              {found ? (
                <>
                  <span className="text-hub-blue-ink">{found.toLocaleString('ko-KR')}개</span>{' '}
                  찾았어요
                </>
              ) : (
                '조건에 맞는 집이 없어요'
              )}
            </p>
            <button
              type="button"
              onClick={finder.reset}
              className="text-hub-muted hover:text-hub-ink focus-visible:outline-ring min-h-11 shrink-0 cursor-pointer text-sm font-semibold underline underline-offset-4 focus-visible:outline-2"
            >
              조건 초기화
            </button>
          </div>
          {found > 0 ? (
            <>
              <ChipGroup
                label="정렬"
                options={finder.sortOptions}
                isSelected={(value) => value === finder.sort}
                onSelect={finder.changeSort}
              />
              <HomeList homes={finder.list} basis={basis} onConvert={onConvert} />
              {finder.remaining > 0 && (
                <Button
                  type="button"
                  variant="secondary"
                  onClick={finder.showMore}
                  className="min-h-12 cursor-pointer rounded-xl text-[0.9375rem] font-semibold"
                >
                  {finder.remaining.toLocaleString('ko-KR')}개 더 보기
                </Button>
              )}
            </>
          ) : (
            <div className="bg-hub-canvas grid gap-3 rounded-2xl p-4">
              {finder.changes.length > 0 ? (
                <>
                  <p className="font-bold">조건을 하나만 바꾸면 볼 수 있어요</p>
                  {finder.changes.map(({ kind, label, count, filters: next }) => (
                    <button
                      key={kind}
                      type="button"
                      onClick={() => finder.replaceFilters(next)}
                      className="hover:bg-hub-card-hover focus-visible:outline-ring flex min-h-13 cursor-pointer items-center justify-between gap-3 rounded-xl bg-white px-3.5 text-left text-[0.9375rem] focus-visible:outline-2 focus-visible:outline-offset-2"
                    >
                      <span>{label}</span>
                      <strong className="text-hub-blue-ink shrink-0">{count}개 보기</strong>
                    </button>
                  ))}
                </>
              ) : (
                <p>하나만 바꿔서는 맞는 집이 없어요. 조건을 초기화해 보세요.</p>
              )}
            </div>
          )}
          <p className="text-hub-muted text-[0.8125rem] leading-relaxed">
            단지·면적·금액이 같은 집은 하나로 합쳤어요. 공급 유형마다 신청 자격이 달라요. 최종
            내용은 공고문에서 확인해 주세요.
          </p>
        </div>
      </div>
    </DetailCard>
  );
}
