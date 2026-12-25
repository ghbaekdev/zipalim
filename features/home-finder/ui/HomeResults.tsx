import type { HousingBrief } from '@/entities/housing-notices/model/housingDetail';

import Button from '@/shared/ui/Button';

import type { FinderHome, PriceBasis } from '../model/homeFinder';
import type { HomeFinder } from '../model/useHomeFinder';
import ChipGroup from './ChipGroup';
import HomeList from './HomeList';

type Props = {
  finder: HomeFinder;
  basis: PriceBasis;
  /** 보증금에서 계약금이 차지하는 비율. 모르면 null */
  contractPercent: HousingBrief['contractDepositPercent'];
  /** 집마다 적을 유형 이름. 적지 않으면 null */
  supplyLabel: (type: string) => string | null;
  onConvert?: (home: FinderHome) => void;
};

/** 조건에 맞는 집 목록. 없으면 조건을 바꾸는 방법을 보여준다. */
export default function HomeResults({
  finder,
  basis,
  contractPercent,
  supplyLabel,
  onConvert,
}: Props) {
  const { found, remaining, expanded, changes, hint } = finder;
  return (
    <div className="mt-5 grid min-w-0 gap-3">
      <div className="flex items-center justify-between gap-3">
        <p aria-live="polite" className="text-lg font-bold">
          {found ? (
            <>
              <span className="text-hub-blue-ink">{found.toLocaleString('ko-KR')}개</span> 찾았어요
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
          <HomeList
            homes={finder.list}
            allTiers={finder.allTiers}
            basis={basis}
            contractPercent={contractPercent}
            supplyLabel={supplyLabel}
            onConvert={onConvert}
          />
          {remaining > 0 && (
            <Button
              type="button"
              variant="secondary"
              aria-expanded={expanded}
              onClick={finder.toggleExpanded}
              className="min-h-12 cursor-pointer rounded-xl text-[0.9375rem] font-semibold"
            >
              {expanded ? '집 목록 접기' : `나머지 ${remaining.toLocaleString('ko-KR')}개 집 보기`}
            </Button>
          )}
        </>
      ) : (
        <div className="bg-hub-canvas grid gap-3 rounded-2xl p-4">
          {hint && <p className="leading-relaxed">{hint}</p>}
          {changes.length > 0 ? (
            <>
              <p className="font-bold">조건을 하나만 바꾸면 볼 수 있어요</p>
              {changes.map(({ kind, label, count, filters: next }) => (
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
    </div>
  );
}
