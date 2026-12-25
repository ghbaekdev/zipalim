import type { MyPriceTier } from '@/entities/housing-notices/lib/myPriceTier';
import type { PriceTier } from '@/entities/housing-notices/model/housingDetail';

import { myTierTexts, tierIntro, tierOptions } from '../lib/tierTexts';
import ChipGroup from './ChipGroup';

type Props = {
  tiers: PriceTier[];
  /** 우리 집의 구간. 정하지 못하면 null */
  mine: MyPriceTier | null;
  /** 고른 구간의 supplyType. 모두 보면 null */
  value: string | null;
  onChange: (supplyType: string | null) => void;
};

/** 같은 집의 금액이 소득으로 갈리는 공고에서 어느 구간의 금액을 볼지 고른다. */
export default function TierSwitch({ tiers, mine, value, onChange }: Props) {
  const texts = mine && myTierTexts(tiers, mine);
  return (
    <div className="grid gap-3">
      <div className="text-[0.9375rem] leading-relaxed">
        <p className="text-hub-muted">{tierIntro(tiers)}</p>
        {texts && (
          <>
            <p className="mt-1 text-[1.0625rem] font-bold">{texts.title}</p>
            <p className="text-hub-muted tabular-nums">{texts.basis}</p>
          </>
        )}
      </div>
      <ChipGroup
        label="금액 구간"
        options={tierOptions(tiers, mine)}
        isSelected={(supplyType) => supplyType === value}
        onSelect={onChange}
      />
    </div>
  );
}
