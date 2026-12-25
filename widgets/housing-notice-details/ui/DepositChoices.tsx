'use client';

import { useId, useState } from 'react';
import type { ReactNode } from 'react';

import { formatKrw } from '@/entities/housing-notices/lib/formatHousingFacts';

import type { DepositChoice, DepositRow } from '../lib/depositChoices';

type Props = {
  /** 둘 이상 */
  choices: DepositChoice[];
  /** 머리의 금액과 같은 비율. 모르면 null이고 가장 낮은 비율부터 보여준다. */
  basicPercent: number | null;
  /** 집을 세는 말. '세대'나 '호' */
  unit: string;
  /** 금액을 적은 공고문 쪽 링크 */
  source?: ReactNode;
};

const optionClass =
  'has-focus-visible:outline-ring has-checked:bg-hub-filter-blue-surface hover:bg-hub-filter-hover bg-hub-filter-surface relative flex min-h-11 min-w-20 flex-1 cursor-pointer items-center justify-center rounded-[0.875rem] px-3.5 py-2.5 font-bold tabular-nums has-checked:shadow-[inset_0_0_0_2px_var(--color-primary)] has-focus-visible:outline-2 has-focus-visible:outline-offset-2 motion-safe:transition-colors sm:flex-none';

/** 보증금 비율을 고르면 모든 집의 보증금과 월세가 함께 바뀐다. 고르지 않은 비율도 첫 HTML에 남긴다. */
export default function DepositChoices({ choices, basicPercent, unit, source }: Props) {
  const id = useId();
  const [selected, setSelected] = useState(basicPercent ?? choices[0].percent);
  return (
    <section aria-labelledby={`${id}-label`}>
      <h3 id={`${id}-label`} className="font-bold">
        보증금 비율
      </h3>
      <div
        role="radiogroup"
        aria-labelledby={`${id}-label`}
        aria-describedby={`${id}-help`}
        className="mt-2 flex flex-wrap gap-2"
      >
        {choices.map(({ percent }) => (
          <label key={percent} className={optionClass}>
            <input
              type="radio"
              name={id}
              value={percent}
              checked={percent === selected}
              onChange={() => setSelected(percent)}
              className="sr-only"
            />
            {percent}%
          </label>
        ))}
      </div>
      <div className="mt-1 flex min-h-11 flex-wrap items-center justify-between gap-x-3">
        <p id={`${id}-help`} className="text-hub-muted text-sm">
          공고문에 적힌 비율 중에서 골라요
        </p>
        {source}
      </div>
      {choices.map(({ percent, rows }) => (
        <section
          key={percent}
          aria-label={`보증금 ${percent}% 금액`}
          hidden={percent !== selected}
          className="mt-1 space-y-5"
        >
          {[...Map.groupBy(rows, ({ place }) => place)].map(([place, homes], _, places) => (
            <div key={place}>
              {places.length > 1 && <h4 className="mb-2 font-bold">{place}</h4>}
              <ul className="grid gap-2.5 sm:grid-cols-2">
                {homes.map((home, index) => (
                  <HomeRow key={index} home={home} unit={unit} />
                ))}
              </ul>
            </div>
          ))}
        </section>
      ))}
    </section>
  );
}

function HomeRow({ home, unit }: { home: DepositRow; unit: string }) {
  const { supplyType, houseType, exclusiveAreaM2, count, depositKrw, monthlyRentKrw, basic } = home;
  const details = [
    supplyType,
    exclusiveAreaM2 !== null && `전용 ${exclusiveAreaM2}㎡`,
    count !== null && `${count.toLocaleString('ko-KR')}${unit}`,
  ].filter(Boolean);
  return (
    <li className="bg-hub-canvas rounded-2xl p-4 leading-relaxed tabular-nums">
      <p className="text-[1.0625rem] font-extrabold">{houseType}</p>
      <p className="text-hub-muted text-sm">{details.join(' · ')}</p>
      <div className="mt-2 font-semibold">
        <p>보증금 {depositKrw === null ? '확인 필요' : formatKrw(depositKrw)}</p>
        {monthlyRentKrw !== null && (
          <p>{monthlyRentKrw === 0 ? '월세 없음' : `월 ${formatKrw(monthlyRentKrw)}`}</p>
        )}
      </div>
      {basic && (
        <p className="text-hub-muted mt-1 text-sm">
          이 비율의 금액은 확인이 필요해 기본 금액을 적었어요
        </p>
      )}
    </li>
  );
}
