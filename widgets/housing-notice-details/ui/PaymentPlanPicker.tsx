'use client';

import { useId, useState } from 'react';
import type { ReactNode } from 'react';

type Props = {
  options: {
    name: string;
    /** 고르면 아래에 보이는 내용 */
    panel: ReactNode;
  }[];
};

const optionClass =
  'has-focus-visible:outline-ring has-checked:bg-hub-filter-blue-surface hover:bg-hub-filter-hover bg-hub-filter-surface relative flex min-h-11 cursor-pointer items-center rounded-[0.875rem] px-3.5 py-2.5 text-[0.9375rem] leading-normal font-bold has-checked:shadow-[inset_0_0_0_2px_var(--color-primary)] has-focus-visible:outline-2 has-focus-visible:outline-offset-2 motion-safe:transition-colors';

/** 어느 분양 방식의 금액을 볼지 고른다. 고르지 않은 방식의 내용도 첫 HTML에 남긴다. */
export default function PaymentPlanPicker({ options }: Props) {
  const id = useId();
  const [selected, setSelected] = useState(0);
  return (
    <>
      <p id={`${id}-label`} className="text-hub-muted mt-2 text-sm font-semibold">
        분양 방식
      </p>
      <div
        role="radiogroup"
        aria-labelledby={`${id}-label`}
        className="mt-1.5 mb-2 grid gap-2 sm:grid-cols-2"
      >
        {options.map(({ name }, index) => (
          <label key={index} className={optionClass}>
            <input
              type="radio"
              name={id}
              value={index}
              checked={index === selected}
              onChange={() => setSelected(index)}
              className="sr-only"
            />
            {name}
          </label>
        ))}
      </div>
      {options.map(({ name, panel }, index) => (
        <section key={index} aria-label={`${name} 금액`} hidden={index !== selected}>
          {panel}
        </section>
      ))}
    </>
  );
}
