'use client';

import { motion } from 'motion/react';
import { ToggleGroup } from 'radix-ui';
import { useId } from 'react';

import { cn } from '@/shared/lib/cn';

type ChoiceGroupProps<T extends string> = {
  label: string;
  hint?: string;
  name?: string;
  value: T | '';
  onValueChange: (value: T | '') => void;
  options: readonly { value: T; label: string }[];
  /** 글자가 길어 한 줄에 다 넣기 좁을 때 두 칸씩 놓는다. */
  twoColumns?: boolean;
};

/** 하나만 고르는 버튼 묶음. 고른 버튼을 다시 누르면 선택이 풀리고 값이 빈 문자열이 된다. */
export default function ChoiceGroup<T extends string>({
  label,
  hint,
  name,
  value,
  onValueChange,
  options,
  twoColumns,
}: ChoiceGroupProps<T>) {
  const id = useId();
  return (
    <div className="grid gap-2">
      <p id={`${id}-label`} className="text-[0.9375rem] font-semibold">
        {label}
      </p>
      {hint && (
        <p id={`${id}-hint`} className="text-hub-muted text-sm">
          {hint}
        </p>
      )}
      {name && <input type="hidden" name={name} value={value} />}
      <ToggleGroup.Root
        type="single"
        data-slot="choice-group"
        aria-labelledby={`${id}-label`}
        aria-describedby={hint ? `${id}-hint` : undefined}
        value={value}
        onValueChange={(next) => onValueChange(next as T | '')}
        className={cn('grid gap-2', twoColumns ? 'grid-cols-2' : 'auto-cols-fr grid-flow-col')}
      >
        {options.map((option) => (
          <ToggleGroup.Item
            key={option.value}
            value={option.value}
            className="bg-hub-filter-surface text-hub-muted data-[state=off]:hover:bg-hub-filter-hover focus-visible:outline-ring data-[state=on]:text-hub-blue-ink relative min-h-12 cursor-pointer rounded-xl px-1 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed data-[state=on]:font-bold sm:text-[0.9375rem]"
          >
            {option.value === value && (
              // layoutDependency: 위쪽 입력이 펼쳐져 묶음이 밀릴 때는 배경이 따로 움직이지 않는다.
              <motion.span
                layoutId={`${id}-selected`}
                layoutDependency={value}
                aria-hidden="true"
                className="bg-hub-filter-blue-surface absolute inset-0 rounded-xl shadow-[inset_0_0_0_2px_var(--color-primary)]"
              />
            )}
            <span className="relative">{option.label}</span>
          </ToggleGroup.Item>
        ))}
      </ToggleGroup.Root>
    </div>
  );
}
