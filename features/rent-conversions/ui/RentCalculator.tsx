'use client';

import type { ConversionTerms } from '@/entities/housing-notices/lib/convertRent';
import { formatKrw } from '@/entities/housing-notices/lib/formatHousingFacts';

import Badge from '@/shared/ui/Badge';
import Checkbox from '@/shared/ui/Checkbox';
import Label from '@/shared/ui/Label';
import Select, { SelectItem } from '@/shared/ui/Select';

import type { RentCalculation } from '../model/rentConversion';
import { RentConversionKind } from '../model/rentConversion';
import { useRentConversion } from '../model/useRentConversion';
import DepositSlider from './DepositSlider';
import MonthlyCostTable from './MonthlyCostTable';
import NumberField from './NumberField';

type Props = { calculation: RentCalculation };

const RATE_ERROR = '0~20 사이로 입력해 주세요.';

export default function RentCalculator({ calculation }: Props) {
  const { places } = calculation;
  const manual = calculation.kind === RentConversionKind.MANUAL;
  const state = useRentConversion(calculation);
  const { place, unit, terms, range, steps, comparison } = state;
  const movable = steps && (steps.min < 0 || steps.max > 0);

  return (
    <div className="mt-4 grid gap-5 lg:grid-cols-2 lg:items-start lg:gap-8">
      <div className="grid min-w-0 gap-5">
        {places.length > 1 ? (
          <div className="grid min-w-0 gap-2">
            <p className="text-[0.9375rem] font-semibold">단지</p>
            <Select aria-label="단지" value={place.name} onValueChange={state.selectPlace}>
              {places.map(({ name }) => (
                <SelectItem key={name} value={name}>
                  {name}
                </SelectItem>
              ))}
            </Select>
          </div>
        ) : (
          <p className="text-hub-muted text-sm">{place.name}</p>
        )}
        <div className="grid min-w-0 gap-2">
          <p className="text-[0.9375rem] font-semibold">공급 유형·주택형</p>
          <Select aria-label="공급 유형·주택형" value={unit.key} onValueChange={state.selectUnit}>
            {place.units.map(({ key, label }) => (
              <SelectItem key={key} value={key}>
                {label}
              </SelectItem>
            ))}
          </Select>
        </div>
        {manual && (
          <div className="grid gap-3">
            <p className="text-hub-muted text-[0.9375rem]">
              공고문에 전환 이율이 없어요. 공급 기관에 확인한 이율을 넣으면 계산할 수 있어요.
            </p>
            <NumberField
              label="전환 이율 (연 %)"
              placeholder="확인한 이율"
              inputMode="decimal"
              value={state.manualRateText}
              error={state.manualRateInvalid ? '0보다 크고 20 이하로 입력해 주세요.' : undefined}
              onChange={state.changeManualRate}
            />
          </div>
        )}
        {movable && range && (
          <DepositSlider
            baseKrw={unit.depositKrw}
            depositKrw={state.depositKrw}
            stepKrw={range.stepKrw}
            step={state.step}
            min={steps.min}
            max={steps.max}
            onChange={state.setStep}
          />
        )}
        {terms && steps && !manual && <Limits terms={terms} min={steps.min} max={steps.max} />}
      </div>
      {movable && comparison && terms && range && (
        <div className="grid min-w-0 gap-4">
          <div className="grid gap-3">
            <Label className="flex min-h-11 cursor-pointer items-center justify-between gap-3 text-[0.9375rem] font-semibold">
              대출이자도 함께 계산
              <Checkbox
                className="size-5.5"
                checked={state.loanOn}
                onCheckedChange={(checked) => state.setLoanOn(checked === true)}
              />
            </Label>
            {state.loanOn && (
              <div className="grid grid-cols-2 gap-2">
                <NumberField
                  label="내 현금 (만원)"
                  placeholder="예: 5000"
                  inputMode="numeric"
                  value={state.cashText}
                  error={state.cashInvalid ? '만원 단위 숫자로 입력해 주세요.' : undefined}
                  onChange={state.setCashText}
                />
                <NumberField
                  label="대출 금리 (연 %)"
                  placeholder="예: 3.0"
                  inputMode="decimal"
                  value={state.loanRateText}
                  error={state.loanRateInvalid ? RATE_ERROR : undefined}
                  onChange={state.setLoanRateText}
                />
              </div>
            )}
          </div>
          <div className="bg-hub-canvas rounded-2xl px-4 pt-4 pb-1.5 tabular-nums">
            {manual && <Badge tone="amber">참고용</Badge>}
            <p
              aria-live="polite"
              className="mt-1 mb-3 text-xl leading-snug font-extrabold tracking-tight"
            >
              {comparison.headline}
            </p>
            <MonthlyCostTable
              base={comparison.base}
              changed={comparison.changed}
              withLoan={state.loan !== null}
            />
          </div>
          <div className="text-hub-muted text-[0.8125rem] leading-relaxed">
            <p>
              {manual
                ? '관리비 별도 · 한도는 공급 기관에 확인해 주세요.'
                : `관리비 별도 · ${describeTerms(terms, range.stepKrw)} (공고문 기준)`}
            </p>
            <p>
              계약 시점에 임대조건이 바뀔 수 있어요. 대출 가능 여부와 한도는 은행에서 확인해 주세요.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

function describeTerms({ increase, decrease }: ConversionTerms, stepKrw: number) {
  return [
    increase && `증액 연 ${increase.ratePercent}%`,
    decrease && `감액 연 ${decrease.ratePercent}%`,
    `${formatKrw(stepKrw)} 단위`,
  ]
    .filter(Boolean)
    .join(', ');
}

type LimitsProps = { terms: ConversionTerms; min: number; max: number };

/** 움직일 수 없는 방향이 있으면 이유를 적는다. */
function Limits({ terms, min, max }: LimitsProps) {
  const reasons = [
    !terms.increase && '이 공고에서는 보증금을 올리는 전환을 계산할 수 없어요.',
    terms.increase && max === 0 && '보증금을 올릴 수 있는 한도를 공고문에서 확인해 주세요.',
    !terms.decrease && '이 공고에서는 보증금을 낮추는 전환을 계산할 수 없어요.',
    terms.decrease && min === 0 && '보증금을 낮출 수 있는 한도를 공고문에서 확인해 주세요.',
  ].filter((reason) => typeof reason === 'string');
  if (!reasons.length) return null;
  return (
    <ul className="text-hub-muted grid gap-1 text-sm">
      {reasons.map((reason) => (
        <li key={reason}>{reason}</li>
      ))}
    </ul>
  );
}
