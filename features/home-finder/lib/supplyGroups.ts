import type { HouseholdProfile } from '../../../entities/household-profiles/model/types';
import { assetClassOf } from '../../../entities/housing-notices/lib/assessAssets.ts';
import {
  isNewlywedsOnly,
  type TargetRules,
} from '../../../entities/housing-notices/lib/assessHousehold.ts';
import { AssetClass, labelClasses } from '../../../entities/housing-notices/lib/assetClass.ts';
import {
  amountText,
  areaText,
  rentText,
  unitAmounts,
} from '../../../entities/housing-notices/lib/figureText.ts';
import type { Figure } from '../../../entities/housing-notices/model/figure';
import type { HousingTarget } from '../../../entities/housing-notices/model/housingDetail';
import type { FinderHome, FinderPlan, SupplyGroup } from '../model/homeFinder';
import { FinderMode, MoveIn, PriceBasis } from '../model/homeFinder.ts';
import { sortedPrices } from './sortedPrices.ts';

/** 따로 자격이 필요한 집 */
const accessibleName = /주거약자|무장애/;
const withIncome = /소득\s*(?:있음|有)/;
const withoutIncome = /소득\s*(?:없음|無)/;
/** labelClasses가 다루지 않는 계층. 둘 이상 적혀 있으면 어느 계층의 집인지 알 수 없다. */
const otherClasses = [/수급|차상위/, /한부모/, /장애인/, /다자녀/, /신생아/, /자립준비/];

/** 집에 적힌 공급 유형 이름. 금액 구간으로 합친 집은 모든 구간의 이름이다. */
export const supplyNames = ({ tiers, supplies }: Pick<FinderHome, 'tiers' | 'supplies'>) => [
  ...new Set([...tiers.map(({ supplyType }) => supplyType), ...supplies.map(({ type }) => type)]),
];

/** 유형 이름이 말하는 입주 시기. 둘 다 적혔거나 없으면 null */
export function moveInOf(supplyType: string): MoveIn | null {
  const isNew = supplyType.includes('신규');
  const isWaitlist = /재공급|예비/.test(supplyType);
  if (isNew === isWaitlist) return null;
  return isNew ? MoveIn.NEW : MoveIn.WAITLIST;
}

/** 유형 이름만으로 공고에서 무엇을 먼저 고를지와, 처음 보여줄 집을 정한다. */
export function finderPlan(
  allHomes: FinderHome[],
  targets: HousingTarget[],
  basis: PriceBasis,
): FinderPlan {
  const { homes, excluded } = withoutAccessible(allHomes);
  if (isNewlywedsOnly(targets)) return { mode: FinderMode.NEWLYWED, homes, groups: [], excluded };
  if (!isSplitByClass(homes)) return { mode: FinderMode.PLAIN, homes, groups: [], excluded };
  const shown = withoutIncomeTwins(homes);
  const labels = [...new Set(homes.flatMap(supplyNames).map(groupLabel))];
  const groups = labels.map((label) => toGroup(label, shown, homes, basis));
  return { mode: FinderMode.SUPPLY, homes: shown, groups: groups.toSorted(byGroup), excluded };
}

/** 묶음에 속한 집. 다른 유형의 호수는 뺀다. */
export const groupHomes = ({ types }: Pick<SupplyGroup, 'types'>, homes: FinderHome[]) =>
  // 금액 구간으로 합친 집은 supplies에 첫 구간의 이름만 있어 구간 이름도 본다.
  keepSupplies(homes, ({ tiers }, type) =>
    [type, ...tiers.map(({ supplyType }) => supplyType)].some((name) => types.includes(name)),
  );

/** 저장한 조건으로 신청할 묶음을 하나로 정할 수 있을 때만 돌려준다. */
export function mySupplyGroup(
  { groups }: FinderPlan,
  profile: HouseholdProfile | null,
  asOf: string,
  /** 공고가 따로 정한 혼인 기간과 나이. 없으면 흔한 기준을 쓴다. */
  rules: TargetRules = { marriage: null, ageRange: null },
): SupplyGroup | null {
  const mine = profile && assetClassOf(rules, profile, asOf);
  if (!mine) return null;
  const [group, ...others] = groups.filter(({ label }) => labelClasses(label).includes(mine));
  return group && !others.length ? group : null;
}

/** 고른 묶음의 머리 숫자. 모르는 값의 칸은 뺀다. */
export function groupFigures(group: SupplyGroup, homes: FinderHome[], basis: PriceBasis): Figure[] {
  const mine = groupHomes(group, homes);
  return [
    { label: `${group.label} 집`, value: groupSize(group) },
    { label: '면적', value: areaText(mine.map(({ exclusiveAreaM2 }) => exclusiveAreaM2)) },
    {
      label: basis === PriceBasis.DEPOSIT ? '전세금' : '보증금',
      value: amountText(mine.flatMap((home) => unitAmounts(home, 'depositKrw'))),
    },
    { label: '월세', value: rentText(mine.flatMap((home) => unitAmounts(home, 'monthlyRentKrw'))) },
  ].flatMap(({ label, value }) => (value === null ? [] : [{ label, value }]));
}

/** '15개 단지 · 140호'. 호수를 모르면 단지 수만 */
export function groupSize({ placeCount, units }: Pick<SupplyGroup, 'placeCount' | 'units'>) {
  const places = `${placeCount.toLocaleString('ko-KR')}개 단지`;
  return units === null ? places : `${places} · ${units.toLocaleString('ko-KR')}호`;
}

/** 맞는 유형만 남긴다. 남는 유형이 없는 집은 뺀다. */
function keepSupplies(homes: FinderHome[], keep: (home: FinderHome, type: string) => boolean) {
  return homes.flatMap((home) => {
    const supplies = home.supplies.filter(({ type }) => keep(home, type));
    return supplies.length ? [{ ...home, supplies }] : [];
  });
}

const sumUnits = (homes: FinderHome[]) =>
  homes
    .flatMap(({ supplies }) => supplies)
    .reduce<number | null>(
      (sum, { count }) => (sum === null || count === null ? null : sum + count),
      0,
    );

const placeKey = ({ name, address }: FinderHome) => JSON.stringify([name, address]);
const spaceKey = (home: FinderHome) => JSON.stringify([placeKey(home), home.exclusiveAreaM2]);

function withoutAccessible(homes: FinderHome[]): Pick<FinderPlan, 'homes' | 'excluded'> {
  const rest = keepSupplies(homes, (_, type) => !accessibleName.test(type));
  const accessible = keepSupplies(homes, (_, type) => accessibleName.test(type));
  if (!accessible.length || !rest.length) return { homes, excluded: null };
  // 같은 단지·면적이 여러 유형으로 나오면 같은 집을 금액마다 적었을 수 있어 더하지 않는다.
  const mayRepeat = [...Map.groupBy(accessible, spaceKey).values()].some(
    (same) => new Set(same.flatMap(supplyNames)).size > 1,
  );
  return { homes: rest, excluded: { units: mayRepeat ? null : sumUnits(accessible) } };
}

/** 묶음 이름. '청년 계층 소득無' → '청년' */
const groupLabel = (type: string) =>
  type
    .replace(withIncome, '')
    .replace(withoutIncome, '')
    .replace(/계층/, '')
    .replace(/\(\s*\)/, '')
    .trim();

/** 유형 이름에 분명히 적힌 계층 하나를 구분하는 값. 없거나 여럿이면 null */
function classOf(label: string): string | null {
  const classes = labelClasses(label);
  if (classes.length) return classes.length === 1 ? classes[0] : null;
  if (/외|일반/.test(label)) return null;
  const others = otherClasses.filter((name) => name.test(label));
  return others.length === 1 ? others[0].source : null;
}

/** 모든 유형 이름에 계층이 하나씩 적혀 있고, 그 계층이 둘 이상인지 */
function isSplitByClass(homes: FinderHome[]) {
  if (homes.every(({ tiers }) => tiers.length > 0)) return false;
  const classes = new Set(homes.flatMap(supplyNames).map((name) => classOf(groupLabel(name))));
  return classes.size > 1 && !classes.has(null);
}

/** 소득이 있을 때와 없을 때로 두 번 적힌 집은 소득이 없을 때의 줄만 남긴다. */
function withoutIncomeTwins(homes: FinderHome[]) {
  const twinKey = (home: FinderHome, type: string) =>
    JSON.stringify([spaceKey(home), groupLabel(type)]);
  const twins = new Set(
    homes.flatMap((home) =>
      home.supplies.flatMap(({ type }) => (withoutIncome.test(type) ? [twinKey(home, type)] : [])),
    ),
  );
  return keepSupplies(
    homes,
    (home, type) => !(withIncome.test(type) && twins.has(twinKey(home, type))),
  );
}

function toGroup(
  label: string,
  shown: FinderHome[],
  all: FinderHome[],
  basis: PriceBasis,
): SupplyGroup {
  const typesIn = (homes: FinderHome[]) => [
    ...new Set(homes.flatMap(supplyNames).filter((name) => groupLabel(name) === label)),
  ];
  const types = typesIn(shown);
  const homes = groupHomes({ types }, shown);
  const hidesIncome = typesIn(all).length > types.length;
  return {
    id: label,
    label,
    types,
    placeCount: new Set(homes.map(placeKey)).size,
    units: sumUnits(homes),
    minPriceKrw: sortedPrices(homes, basis)[0] ?? null,
    note: hidesIncome ? incomeNote(types) : null,
  };
}

function incomeNote(types: string[]) {
  const text = '소득이 없을 때 금액이에요. 소득이 있으면 조금 더 비싸요.';
  const named = types.filter((type) => withoutIncome.test(type));
  return named.length === types.length ? text : `'${named.join("', '")}' 집은 ${text}`;
}

/** 신혼부부, 그다음 단지가 많은 순 */
function byGroup(a: SupplyGroup, b: SupplyGroup) {
  const rank = ({ label }: SupplyGroup) =>
    Number(!labelClasses(label).includes(AssetClass.NEWLYWED));
  return rank(a) - rank(b) || b.placeCount - a.placeCount;
}
