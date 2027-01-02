'use client';

import { useRouter } from 'next/navigation';
import { useOptimistic, useTransition } from 'react';

import Select, { SelectItem } from '@/shared/ui/Select';

import { personalizedBenefitsUrl } from '../lib/benefitPaths';

type Props = {
  /** 지금 적용한 희망 지역. 현재 거주지면 빈 문자열 */
  region: string;
  desiredRegions: string[];
  group: string;
};

/** 맞춤 혜택을 볼 지역. 고르면 바로 결과를 바꾼다. */
export default function BenefitRegionSelect({ region, desiredRegions, group }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [selected, setSelected] = useOptimistic(region);

  return (
    <div className="w-full lg:ml-auto lg:w-72" aria-busy={pending}>
      <Select
        value={selected}
        onValueChange={(next) =>
          startTransition(() => {
            setSelected(next);
            router.push(personalizedBenefitsUrl(group, next), { scroll: false });
          })
        }
        aria-label="결과에 적용할 지역"
        className="w-full"
      >
        <SelectItem value="">현재 거주지 기준</SelectItem>
        {desiredRegions.map((area) => (
          <SelectItem key={area} value={area}>
            {`${area.replace('|', ' ')} · 이사 후 검토`}
          </SelectItem>
        ))}
      </Select>
      <p role="status" className="sr-only">
        {pending && '고른 지역의 혜택을 불러오는 중이에요.'}
      </p>
    </div>
  );
}
