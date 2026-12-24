import { formatKrw } from '@/entities/housing-notices/lib/formatHousingFacts';

import type { PriceBasis } from '../model/homeFinder';
import { PRICE_RULES } from '../model/homeFinder';
import type { HomeFinder } from '../model/useHomeFinder';
import BudgetField from './BudgetField';
import ChipGroup from './ChipGroup';
import PriceChart from './PriceChart';

type Props = { finder: HomeFinder; basis: PriceBasis };

/** 예산 입력, 가격대별 그래프, 빠른 선택. 공고의 금액을 하나도 모르면 그리지 않는다. */
export default function BudgetFilter({ finder, basis }: Props) {
  const { budget, filters, found } = finder;
  if (!budget) return null;
  const { chart, quick, raise } = budget;
  const rule = PRICE_RULES[basis];
  return (
    <div className="grid gap-2">
      <BudgetField
        basis={basis}
        value={finder.text}
        invalid={finder.invalid}
        onChange={finder.changeText}
      />
      {chart && (
        <PriceChart
          label={`${rule.name}별 집 수 그래프. 지금 예산 안에 ${found}개`}
          axis={chart.axis}
          bars={chart.bars}
        />
      )}
      <ChipGroup
        label={`${rule.name} 빠른 선택`}
        options={[
          { value: null, label: '전체' },
          ...quick.map((value) => ({ value, label: formatKrw(value) })),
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
  );
}
