'use client';

import type { ComponentProps } from 'react';

import { requestRentUnit } from '@/features/rent-conversions/model/rentUnitRequest';

import HomeFinderCard from './HomeFinderCard';

type Props = Omit<ComponentProps<typeof HomeFinderCard>, 'onConvert'>;

/** 전환 계산기가 있는 공고의 집 찾기. 고른 집을 계산기에서 연다. */
export default function ConvertibleHomeFinder(props: Props) {
  return (
    <HomeFinderCard
      {...props}
      onConvert={({ name, depositKrw, monthlyRentKrw }) => {
        if (depositKrw && monthlyRentKrw)
          requestRentUnit({ placeName: name, depositKrw, monthlyRentKrw });
      }}
    />
  );
}
