import type { HousingFacts } from '@/entities/housing-notices/model/housingDetail';

import {
  isNewlywedsOnly,
  newlywedTargets,
} from '../../../entities/housing-notices/lib/assessHousehold.ts';
import { homelessRequirement } from '../../../entities/housing-notices/lib/assessHousingNotice.ts';
import { isWelfareExemption } from '../../../entities/housing-notices/lib/assessmentResult.ts';
import { formatKrw } from '../../../entities/housing-notices/lib/formatHousingFacts.ts';

/** 일부 공급 유형이나 대상에만 기준이 있을 때. 모두에게 걸리는 요건처럼 보이지 않게 한다. */
const BY_SUPPLY_TYPE = '공급 유형에 따라 달라요';

export type EligibilityPoint = { label: string; value: string };

/** "누가 신청할 수 있나요?"에 항상 보이는 요건. 모르거나 요건이 없는 줄은 뺀다. */
export function eligibilityPoints(facts: HousingFacts): EligibilityPoint[] {
  const rows: [string, string | null][] = [
    ['대상', facts.targetGroups.join(', ') || null],
    ['주택', facts.homelessRequired ? homelessRequirement(facts) : null],
    ['혼인', marriageText(facts)],
    ['소득', incomeText(facts.income)],
    ['총자산', assetsText(facts.assets)],
    ['청약통장', facts.subscriptionAccount.required ? '필요해요' : null],
    ['나이', ageText(facts.ageRange)],
  ];
  return rows.flatMap(([label, value]) => (value === null ? [] : [{ label, value }]));
}

function marriageText({ marriage, targetGroups }: HousingFacts) {
  if (marriage?.unmarriedRequired) return '미혼';
  if (!marriage || marriage.maxYears === null) return null;
  if (!targetGroups.some((target) => newlywedTargets.includes(target))) return BY_SUPPLY_TYPE;
  // 다른 대상도 신청하는 공고면 신혼부부에게만 걸리는 기간이다.
  const whose = isNewlywedsOnly(targetGroups) ? '' : '신혼부부는 ';
  return `${whose}${marriage.maxYears}년 이내${marriage.includesEngaged ? ' (예비부부 가능)' : ''}`;
}

function incomeText(income: HousingFacts['income']) {
  // 배점 구간은 점수를 매기는 기준이라 신청 요건이 아니다.
  const tiers = income.filter(({ label }) => !label.includes('배점'));
  const limited = tiers.filter(
    ({ percent, basis, monthlyLimitKrwByHouseholdSize }) =>
      percent !== null || basis !== null || monthlyLimitKrwByHouseholdSize,
  );
  if (!limited.length) return null;
  if (tiers.some(isOpenToAll)) return BY_SUPPLY_TYPE;
  return limited.some(({ label }) => label.includes('맞벌이'))
    ? '가구원 수와 맞벌이에 따라 달라요'
    : '가구원 수에 따라 달라요';
}

function assetsText(assets: HousingFacts['assets']) {
  const limits = assets.flatMap(({ totalAssetsKrw }) => totalAssetsKrw ?? []);
  if (!limits.length) return null;
  if (assets.some(isOpenToAll)) return BY_SUPPLY_TYPE;
  const isSame = limits.length === assets.length && new Set(limits).size === 1;
  return `${formatKrw(Math.min(...limits))} 이하${isSame ? '' : '부터'}`;
}

/** '기준 없음(일반공급)'처럼 기준 없이 신청하는 공급 유형. 수급자만 면제하는 항목은 아니다. */
function isOpenToAll({ label }: { label: string }) {
  return label.startsWith('기준 없음') && !isWelfareExemption(label);
}

function ageText(range: HousingFacts['ageRange']) {
  const { min = null, max = null } = range ?? {};
  const parts = [
    ...(min === null ? [] : [`만 ${min}세 이상`]),
    ...(max === null ? [] : [`만 ${max}세 이하`]),
  ];
  return parts.join(' ') || null;
}
