'use client';

import { useId, useState } from 'react';
import type { ReactNode } from 'react';

type Props = {
  options: {
    name: string;
    /** 이름, 접수일, 결과를 담은 버튼의 내용 */
    label: ReactNode;
    /** 고르면 아래에 보이는 내용 */
    panel: ReactNode;
  }[];
};

const optionClass =
  'has-focus-visible:outline-ring has-checked:bg-hub-filter-blue-surface hover:bg-hub-filter-hover bg-hub-filter-surface relative block min-h-11 cursor-pointer rounded-[0.875rem] px-3.5 py-3 has-checked:shadow-[inset_0_0_0_2px_var(--color-primary)] has-focus-visible:outline-2 has-focus-visible:outline-offset-2 motion-safe:transition-colors';

/** 어느 공급 유형의 기준으로 비교할지 고른다. 고르지 않은 유형의 내용도 첫 HTML에 남긴다. */
export default function TrackPicker({ options }: Props) {
  const name = useId();
  const [selected, setSelected] = useState(0);
  return (
    <>
      <div role="radiogroup" aria-label="공급 유형" className="mt-3 grid gap-2">
        {options.map(({ label }, index) => (
          <label key={index} className={optionClass}>
            <input
              type="radio"
              name={name}
              value={index}
              checked={index === selected}
              onChange={() => setSelected(index)}
              className="sr-only"
            />
            {label}
          </label>
        ))}
      </div>
      {options.map(({ name: track, panel }, index) => (
        <section key={index} aria-label={`${track} 기준`} hidden={index !== selected}>
          {panel}
        </section>
      ))}
    </>
  );
}
