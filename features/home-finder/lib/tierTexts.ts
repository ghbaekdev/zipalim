import {
  formatKrw,
  formatManwon,
} from '../../../entities/housing-notices/lib/formatHousingFacts.ts';
import type { MyPriceTier } from '../../../entities/housing-notices/lib/myPriceTier';
import type { PriceTier } from '../../../entities/housing-notices/model/housingDetail';

/** '소득 80% 초과' → '80% 초과' */
const shortLabel = (label: string) => label.replace(/^소득\s*/, '');

export function tierIntro(tiers: PriceTier[]) {
  const isByRank = tiers.every(({ label }) => /순위/.test(label));
  return `같은 집이라도 ${isByRank ? '순위' : '소득'}에 따라 금액이 달라요.`;
}

/** 우리 집의 구간, 나머지 구간, 모든 구간(null) 순의 버튼 */
export function tierOptions(tiers: PriceTier[], mine: MyPriceTier | null) {
  const isMine = ({ supplyType }: PriceTier) => supplyType === mine?.supplyType;
  const ordered = [...tiers.filter(isMine), ...tiers.filter((tier) => !isMine(tier))];
  return [
    ...ordered.map((tier) => ({
      value: tier.supplyType,
      label: `${shortLabel(tier.label)}${isMine(tier) ? ' (우리 집)' : ''}`,
    })),
    { value: null, label: tiers.length > 2 ? '모두' : '둘 다' },
  ];
}

export function myTierTexts(tiers: PriceTier[], mine: MyPriceTier) {
  const { label, limitKrw, incomeKrw, householdSize } = mine;
  const looksSame = limitKrw !== incomeKrw && formatManwon(limitKrw) === formatManwon(incomeKrw);
  const format = looksSame ? formatKrw : formatManwon;
  const percent = limitPercent(tiers, mine);
  const basis = [`${householdSize}인 가구`, percent && `${percent}%`, '기준'].filter(Boolean);
  return {
    title: `우리 집은 ${shortLabel(label)} 금액이에요`,
    basis: `${basis.join(' ')}은 월 ${format(limitKrw)}이고, 우리 집은 ${format(incomeKrw)}이에요.`,
  };
}

/** 금액을 가르는 소득의 퍼센트. 구간 이름에서 하나로 읽히지 않으면 null */
function limitPercent(tiers: PriceTier[], { limitKrw, householdSize }: MyPriceTier) {
  const percents = tiers.flatMap(
    ({ label, incomeOverKrwByHouseholdSize: over, incomeUpToKrwByHouseholdSize: upTo }) => [
      ...(over?.[householdSize] === limitKrw ? label.matchAll(/(\d+)\s*%\s*초과/g) : []),
      ...(upTo?.[householdSize] === limitKrw ? label.matchAll(/(\d+)\s*%\s*이하/g) : []),
    ],
  );
  const [percent, ...others] = new Set(percents.map(([, value]) => value));
  return percent && !others.length ? percent : null;
}
