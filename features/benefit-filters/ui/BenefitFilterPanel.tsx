'use client';

import {
  BenefitAudience,
  BenefitAudienceLabel,
  type BenefitCategory,
  BenefitCategoryLabel as CATEGORY,
} from '@/entities/benefits/model/types';

import Button from '@/shared/ui/Button';
import Checkbox from '@/shared/ui/Checkbox';
import ChoiceGroup from '@/shared/ui/ChoiceGroup';
import Collapsible, { CollapsibleContent, CollapsibleTrigger } from '@/shared/ui/Collapsible';
import FieldSet, { FieldLegend } from '@/shared/ui/FieldSet';
import FilterPanel from '@/shared/ui/FilterPanel';
import Input from '@/shared/ui/Input';
import Label from '@/shared/ui/Label';
import Select, { SelectItem } from '@/shared/ui/Select';

import { countDetailFilters } from '../lib/filterBenefits';
import { AudienceChoice, MarriageFilter } from '../model/types';
import type { BenefitFiltersState } from '../model/useBenefitFilters';

type Props = Omit<BenefitFiltersState, 'setSort'> & {
  regions: Record<string, string[]>;
  /** 시·군·구별 자체 사업 수. 키는 `시도|시군구` */
  localCount: Record<string, number>;
  /** 지원 분야별 건수와, 건수 많은 순 선택지 */
  counts: Map<BenefitCategory, number>;
  categoryOptions: BenefitCategory[];
};

const audienceOptions = [
  { value: AudienceChoice.ALL, label: '전체' },
  { value: AudienceChoice.YOUTH, label: BenefitAudienceLabel[BenefitAudience.YOUTH] },
  { value: AudienceChoice.NEWLYWED, label: BenefitAudienceLabel[BenefitAudience.NEWLYWED] },
];

/** 지원 혜택 목록의 대상·지역·혼인 상태·세부 조건 필터 */
export default function BenefitFilterPanel({
  filters,
  setAudience,
  changeSido,
  setSigungu,
  setStatus,
  setYears,
  setAge,
  setOwnsHome,
  setIncludeBroad,
  setHideStale,
  toggleCategory,
  reset,
  regions,
  localCount,
  counts,
  categoryOptions,
}: Props) {
  const { sido, sigungu, status, years, age, ownsHome, includeBroad, hideStale, categories } =
    filters;
  const sidos = Object.keys(regions).sort();
  const sigungus = regions[sido] ?? [];
  const detailFilterCount = countDetailFilters(filters);

  return (
    <>
      <ChoiceGroup
        label="대상"
        options={audienceOptions}
        value={filters.audience ?? AudienceChoice.ALL}
        onValueChange={(value) =>
          setAudience(value === '' || value === AudienceChoice.ALL ? null : value)
        }
      />
      <FilterPanel
        activeCount={detailFilterCount}
        reset={
          <Button
            type="button"
            onClick={reset}
            variant="secondary"
            className="min-h-11 cursor-pointer rounded-xl px-4 text-sm font-semibold"
          >
            조건 초기화
          </Button>
        }
        primaryFilters={
          <>
            <Select
              aria-label="시도"
              appearance="filter"
              highlighted={Boolean(sido)}
              value={sido}
              onValueChange={changeSido}
            >
              <SelectItem value="">거주 지역</SelectItem>
              {sidos.map((region) => (
                <SelectItem key={region} value={region}>
                  {region}
                </SelectItem>
              ))}
            </Select>
            {sido && (
              <Select
                aria-label="시군구"
                appearance="filter"
                highlighted={Boolean(sigungu)}
                value={sigungu}
                onValueChange={setSigungu}
                disabled={!sido}
              >
                <SelectItem value="">시군구 전체</SelectItem>
                {sigungus.map((region) => {
                  const count = localCount[`${sido}|${region}`] ?? 0;
                  return (
                    <SelectItem key={region} value={region}>
                      {region}
                      {count ? ` (${count})` : ' (지역 사업 없음)'}
                    </SelectItem>
                  );
                })}
              </Select>
            )}
            <Select
              aria-label="혼인 상태"
              appearance="filter"
              highlighted={status !== MarriageFilter.ANY}
              value={status}
              onValueChange={(value) => setStatus(value as MarriageFilter)}
            >
              <SelectItem value={MarriageFilter.ANY}>혼인 상태</SelectItem>
              <SelectItem value={MarriageFilter.PROSPECTIVE}>예비부부</SelectItem>
              <SelectItem value={MarriageFilter.MARRIED}>혼인신고 함</SelectItem>
            </Select>
          </>
        }
      >
        <div className="grid max-w-xl grid-cols-2 items-start gap-x-3 gap-y-4 text-sm">
          {status === MarriageFilter.MARRIED && (
            <Label className="text-hub-muted grid content-start gap-1.5 font-semibold">
              혼인 경과 년수
              <Input
                type="number"
                min={0}
                step={0.5}
                value={years}
                onChange={(event) => setYears(event.target.value)}
              />
            </Label>
          )}
          <Label className="text-hub-muted grid content-start gap-1.5 font-semibold">
            나이 (부부 중 1명)
            <Input
              type="number"
              min={18}
              value={age}
              onChange={(event) => setAge(event.target.value)}
              placeholder="예: 32"
            />
          </Label>
          <FieldSet className="col-span-2 grid">
            <FieldLegend className="text-hub-muted font-semibold">선택 조건</FieldLegend>
            <Label className="flex min-h-11 items-center gap-2.5 text-[0.9375rem]">
              <Checkbox
                className="size-5"
                checked={ownsHome}
                onCheckedChange={(checked) => setOwnsHome(checked === true)}
              />
              주택 보유
            </Label>
            <Label className="flex min-h-11 items-center gap-2.5 text-[0.9375rem]">
              <Checkbox
                className="size-5"
                checked={includeBroad}
                onCheckedChange={(checked) => setIncludeBroad(checked === true)}
              />
              대상을 포함하는 일반 사업도
            </Label>
            <Label className="flex min-h-11 items-center gap-2.5 text-[0.9375rem]">
              <Checkbox
                className="size-5"
                checked={hideStale}
                onCheckedChange={(checked) => setHideStale(checked === true)}
              />
              마감·오래된 정보 숨김
            </Label>
          </FieldSet>
          {categoryOptions.length > 0 && (
            <Collapsible className="col-span-2">
              <CollapsibleTrigger className="text-hub-muted min-h-11 cursor-pointer py-3 font-semibold before:mr-1 before:inline-block before:content-['▸'] data-[state=open]:before:rotate-90">
                지원 분야{categories.size > 0 && ` · ${categories.size}개 선택`}
              </CollapsibleTrigger>
              <CollapsibleContent>
                {categoryOptions.map((category) => (
                  <Label
                    key={category}
                    className="flex min-h-11 items-center gap-2.5 text-[0.9375rem]"
                  >
                    <Checkbox
                      className="size-5"
                      checked={categories.has(category)}
                      onCheckedChange={(checked) => toggleCategory(category, checked === true)}
                    />
                    {CATEGORY[category] ?? category} ({counts.get(category) ?? 0})
                  </Label>
                ))}
              </CollapsibleContent>
            </Collapsible>
          )}
        </div>
      </FilterPanel>
    </>
  );
}
