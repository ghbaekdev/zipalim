'use client';

import { useState } from 'react';

import TierSwitch from '@/features/home-finder/ui/TierSwitch';

import type { MyPriceTier } from '@/entities/housing-notices/lib/myPriceTier';
import type { PriceTier } from '@/entities/housing-notices/model/housingDetail';

import type { PriceTable } from '../lib/areaPrices';
import AreaPriceList from './AreaPriceList';

type Props = {
  tiers: PriceTier[];
  /** 우리 집의 구간. 정하지 못하면 null */
  mine: MyPriceTier | null;
  /** 구간마다의 금액. 모든 구간을 함께 적은 것은 supplyType이 null이다. */
  tables: { supplyType: string | null; prices: NonNullable<PriceTable> }[];
  /** 집을 세는 말. '세대'나 '호' */
  unit: string;
};

/** 집 찾기가 없는 공고의 구간별 금액. 고르지 않은 구간도 첫 HTML에 남긴다. */
export default function TierPriceList({ tiers, mine, tables, unit }: Props) {
  const [tier, setTier] = useState(mine?.supplyType ?? null);
  return (
    <div className="grid gap-4">
      <TierSwitch tiers={tiers} mine={mine} value={tier} onChange={setTier} />
      {tables.map(({ supplyType, prices }) => (
        <div key={supplyType} hidden={supplyType !== tier}>
          <AreaPriceList prices={prices} unit={unit} />
        </div>
      ))}
    </div>
  );
}
