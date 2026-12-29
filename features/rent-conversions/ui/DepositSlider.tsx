import { Minus, Plus } from 'lucide-react';
import { useId } from 'react';

import { formatKrw } from '@/entities/housing-notices/lib/formatHousingFacts';

import Button from '@/shared/ui/Button';
import Label from '@/shared/ui/Label';

type Props = {
  baseKrw: number;
  depositKrw: number;
  /** 칸 번호의 보증금 */
  depositAt: (step: number) => number;
  /** 기본 보증금이 0인 칸 번호 */
  step: number;
  min: number;
  max: number;
  onChange: (step: number) => void;
};

export default function DepositSlider({
  baseKrw,
  depositKrw,
  depositAt,
  step,
  min,
  max,
  onChange,
}: Props) {
  const id = useId();
  const added = depositKrw - baseKrw;
  const moveLabel = (next: number, action: string) => {
    const moved = Math.abs(depositAt(next) - depositKrw);
    return moved ? `보증금 ${formatKrw(moved)} ${action}` : `보증금 ${action}`;
  };
  const presets = [
    { label: '최소', value: min, disabled: min === 0 },
    { label: '기본', value: 0, disabled: false },
    { label: '최대', value: max, disabled: max === 0 },
  ];
  return (
    <div className="grid gap-1">
      <div className="flex flex-wrap items-baseline justify-between gap-x-2">
        <Label htmlFor={id} className="text-[0.9375rem] font-semibold">
          보증금
        </Label>
        <span className="text-hub-muted text-sm">
          {added === 0
            ? '공고 기본 조건'
            : `기본보다 ${formatKrw(Math.abs(added))} ${added > 0 ? '올림' : '낮춤'}`}
        </span>
      </div>
      <div className="flex items-center justify-between gap-2">
        <Button
          type="button"
          variant="secondary"
          aria-label={moveLabel(step - 1, '낮추기')}
          disabled={step <= min}
          onClick={() => onChange(step - 1)}
          className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-xl disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Minus aria-hidden="true" className="size-5" />
        </Button>
        <strong className="text-center text-[1.375rem] leading-tight font-extrabold tracking-tight">
          {formatKrw(depositKrw)}
        </strong>
        <Button
          type="button"
          variant="secondary"
          aria-label={moveLabel(step + 1, '올리기')}
          disabled={step >= max}
          onClick={() => onChange(step + 1)}
          className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-xl disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Plus aria-hidden="true" className="size-5" />
        </Button>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={1}
        value={step}
        aria-valuetext={formatKrw(depositKrw)}
        onChange={({ currentTarget }) => onChange(Number(currentTarget.value))}
        className="accent-primary focus-visible:outline-ring h-11 w-full cursor-pointer rounded-lg focus-visible:outline-2"
      />
      <div className="grid grid-cols-3 gap-2">
        {presets.map(({ label, value, disabled }) => (
          <Button
            key={label}
            type="button"
            variant="secondary"
            aria-label={`보증금 ${label}`}
            aria-pressed={!disabled && step === value}
            disabled={disabled}
            onClick={() => onChange(value)}
            className="text-hub-muted aria-pressed:bg-hub-filter-blue-surface aria-pressed:text-hub-blue-ink min-h-11 cursor-pointer rounded-xl text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-40"
          >
            {label}
          </Button>
        ))}
      </div>
    </div>
  );
}
