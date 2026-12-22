'use client';

import { requestRentUnit } from '@/features/rent-conversions/model/rentUnitRequest';

import type { FinderHome, PriceBasis } from '../model/homeFinder';
import HomeFinderCard from './HomeFinderCard';

type Props = { homes: FinderHome[]; basis: PriceBasis };

/** 전환 계산기가 있는 공고의 집 찾기. 고른 집을 계산기에서 연다. */
export default function ConvertibleHomeFinder({ homes, basis }: Props) {
  return (
    <HomeFinderCard
      homes={homes}
      basis={basis}
      onConvert={({ name, depositKrw, monthlyRentKrw }) => {
        if (depositKrw && monthlyRentKrw)
          requestRentUnit({ placeName: name, depositKrw, monthlyRentKrw });
      }}
    />
  );
}
