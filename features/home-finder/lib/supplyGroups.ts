import type { HouseholdProfile } from '../../../entities/household-profiles/model/types';
import { EmploymentStatus } from '../../../entities/household-profiles/model/types.ts';
import { assetClassOf } from '../../../entities/housing-notices/lib/assessAssets.ts';
import {
  isNewlywedsOnly,
  type TargetRules,
} from '../../../entities/housing-notices/lib/assessHousehold.ts';
import { AssetClass, labelClasses } from '../../../entities/housing-notices/lib/assetClass.ts';
import {
  amountRows,
  amountText,
  areaText,
  payingRows,
  rentText,
} from '../../../entities/housing-notices/lib/figureText.ts';
import type { Figure } from '../../../entities/housing-notices/model/figure';
import type { HousingTarget } from '../../../entities/housing-notices/model/housingDetail';
import type { FinderHome, FinderPlan, SupplyGroup } from '../model/homeFinder';
import { FinderMode, MoveIn, PriceBasis } from '../model/homeFinder.ts';
import { sortedPrices } from './sortedPrices.ts';

/** 따로 자격이 필요한 집 */
const accessibleName = /주거약자|무장애/;
export const isAccessible = (supplyType: string) => accessibleName.test(supplyType);
const withIncome = /소득\s*(?:있음|有)/;
const withoutIncome = /소득\s*(?:없음|無)/;
/** labelClasses가 다루지 않는 계층. 둘 이상 적혀 있으면 어느 계층의 집인지 알 수 없다. */
const otherClasses = [/수급|차상위/, /한부모/, /장애인/, /다자녀/, /신생아/, /자립준비/];

/** 계층에 더해 갖춰야 하는 자격. '신혼부부·한부모가족'의 한부모는 신청할 수 있는 사람을 넓혀 뺀다. */
const extraRequirement = /수급|차상위|장애인|자립준비|다자녀|신생아|유공자|보훈|북한이탈|철거민/;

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
  /** 보는 사람이 청년일 때 본인 소득이 있는지. 청년이 아니거나 모르면 null */
  hasIncome: boolean | null = null,
): FinderPlan {
  const { homes, excluded } = withoutAccessible(allHomes);
  const mode = isNewlywedsOnly(targets)
    ? FinderMode.NEWLYWED
    : isSplitByClass(homes)
      ? FinderMode.SUPPLY
      : FinderMode.PLAIN;
  const list = (all: FinderHome[]) =>
    mode === FinderMode.SUPPLY ? toGroups(all, basis, hasIncome) : { homes: all, groups: [] };
  return { mode, ...list(homes), excluded, withExcluded: excluded && list(allHomes) };
}

/** 묶음에 속한 집. 다른 유형의 호수와 다른 구간의 금액은 뺀다. */
export const groupHomes = ({ types }: Pick<SupplyGroup, 'types'>, homes: FinderHome[]) =>
  homes.flatMap((home) => {
    const mine = supplyNames(home).filter((name) => types.includes(name));
    if (!mine.length) return [];
    return home.tiers.length
      ? [onlyTiers(home, mine)]
      : keepSupplies([home], (_, type) => mine.includes(type));
  });

/** 고른 구간의 금액만 남긴다. 구간이 하나면 금액이 하나인 집이 된다. */
export function onlyTiers(home: FinderHome, names: string[]): FinderHome {
  const tiers = home.tiers.filter(({ supplyType }) => names.includes(supplyType));
  if (!tiers.length || tiers.length === home.tiers.length) return home;
  const [{ supplyType, depositKrw, monthlyRentKrw }] = tiers;
  return {
    ...home,
    depositKrw,
    monthlyRentKrw,
    tiers: tiers.length > 1 ? tiers : [],
    supplies: home.supplies.map(({ count }) => ({ type: supplyType, count })),
  };
}

/** 고른 구간의 금액으로 바꾼 집. null이면 '둘 다' */
export const homesInTier = (homes: FinderHome[], supplyType: string | null): FinderHome[] =>
  supplyType === null ? homes : homes.map((home) => onlyTiers(home, [supplyType]));

const noRules: TargetRules = { marriage: null, ageRange: null };

/** 저장한 조건으로 신청할 묶음을 하나로 정할 수 있을 때만 돌려준다. */
export function mySupplyGroup(
  { groups }: FinderPlan,
  profile: HouseholdProfile | null,
  asOf: string,
  /** 공고가 따로 정한 혼인 기간과 나이. 없으면 흔한 기준을 쓴다. */
  rules: TargetRules = noRules,
): SupplyGroup | null {
  const mine = profile && assetClassOf(rules, profile, asOf);
  if (!mine) return null;
  const [group, ...others] = groups.filter(({ label }) => labelClasses(label).includes(mine));
  if (!group || others.length) return null;
  // 묶음 이름에는 주거약자용이 빠져 있어 유형 이름으로 본다.
  const needsMore = group.types.some((type) => extraRequirement.test(type) || isAccessible(type));
  return needsMore ? null : group;
}

/** 세대 소득이 있어도 본인 소득이라고 볼 수 없는 고용 상태 */
const mayLackOwnIncome: readonly (EmploymentStatus | null | undefined)[] = [
  EmploymentStatus.JOB_SEEKING,
  EmploymentStatus.STUDENT,
];

/**
 * 청년으로 확정한 사람에게 본인 소득이 있는지. 공고는 본인의 근로·사업 소득으로 금액을 나누는데
 * 우리는 세대 소득을 묻는다. 청년이 아니거나 본인 소득인지 알 수 없으면 null
 */
export function hasYouthIncome(
  profile: HouseholdProfile | null,
  asOf: string,
  rules: TargetRules = noRules,
): boolean | null {
  const income = profile?.housing_conditions?.assessedHouseholdIncomeKrw ?? null;
  if (!profile || income === null) return null;
  if (assetClassOf(rules, profile, asOf) !== AssetClass.YOUTH) return null;
  if (income === 0) return false;
  return mayLackOwnIncome.includes(profile.housing_conditions?.employmentStatus) ? null : true;
}

/** 고른 묶음의 머리 숫자. 모르는 값의 칸은 뺀다. */
export function groupFigures(group: SupplyGroup, homes: FinderHome[], basis: PriceBasis): Figure[] {
  const mine = groupHomes(group, homes);
  const all = amountRows(mine);
  // 전세금으로 견주는 공고는 월세 없는 집이 기준이라 빼지 않는다.
  const rows = basis === PriceBasis.DEPOSIT ? all : payingRows(all);
  return [
    {
      label: [`${group.label} 집`, group.incomeCondition].filter(Boolean).join(' · '),
      value: groupSize(group),
    },
    { label: '면적', value: areaText(mine.map(({ exclusiveAreaM2 }) => exclusiveAreaM2)) },
    {
      label: basis === PriceBasis.DEPOSIT ? '전세금' : '보증금',
      value: amountText(rows.map((row) => row.depositKrw)),
    },
    { label: '월세', value: rentText(rows.map((row) => row.monthlyRentKrw)) },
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
    if (supplies.length === home.supplies.length) return [home];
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

/** 묶음 이름. '청년 계층 소득無' → '청년', '무장애·고령자' → '고령자' */
const groupLabel = (type: string) =>
  type
    .replace(/(?:주거약자|무장애)용?/, '')
    .replace(withIncome, '')
    .replace(withoutIncome, '')
    .replace(/계층/, '')
    .replace(/\(\s*\)/, '')
    .replace(/^[·\s]+|[·\s]+$/g, '') || type;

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

/** 묶음에서 남길 소득 줄. 청년 집만 입력한 소득을 따르고, 나머지는 소득이 없을 때의 줄이다. */
const showsIncome = (label: string, hasIncome: boolean | null) =>
  hasIncome === true && labelClasses(label).includes(AssetClass.YOUTH);

/** 소득이 있을 때와 없을 때로 두 번 적힌 집은 한쪽 줄만 남긴다. */
function withoutIncomeTwins(homes: FinderHome[], hasIncome: boolean | null) {
  const namesOf = (type: string) =>
    showsIncome(groupLabel(type), hasIncome)
      ? { kept: withIncome, folded: withoutIncome }
      : { kept: withoutIncome, folded: withIncome };
  const twinKey = (home: FinderHome, type: string) =>
    JSON.stringify([spaceKey(home), groupLabel(type)]);
  const twins = Map.groupBy(
    homes.flatMap((home) =>
      home.supplies.flatMap(({ type }) =>
        namesOf(type).kept.test(type) ? [{ home, key: twinKey(home, type) }] : [],
      ),
    ),
    ({ key }) => key,
  );
  const foldedLabels = new Set<string>();
  const shown = keepSupplies(homes, (home, type) => {
    if (!namesOf(type).folded.test(type)) return true;
    const isFolded = twins.get(twinKey(home, type))?.some((twin) => knowsAmounts(twin.home, home));
    if (isFolded) foldedLabels.add(groupLabel(type));
    return !isFolded;
  });
  return { shown, foldedLabels };
}

/** other가 아는 금액을 home도 모두 아는지 */
const knowsAmounts = (home: FinderHome, other: FinderHome) =>
  (home.depositKrw !== null || other.depositKrw === null) &&
  (home.monthlyRentKrw !== null || other.monthlyRentKrw === null);

function toGroups(
  homes: FinderHome[],
  basis: PriceBasis,
  hasIncome: boolean | null,
): Pick<FinderPlan, 'homes' | 'groups'> {
  const entered = withoutIncomeTwins(homes, hasIncome);
  // 소득이 있을 때의 금액을 몰라 둘 다 남은 집은 소득이 없을 때의 줄만 남긴다.
  const fallback = hasIncome ? withoutIncomeTwins(entered.shown, null) : null;
  const shown = fallback?.shown ?? entered.shown;
  const byLabel = Map.groupBy(new Set(shown.flatMap(supplyNames)), groupLabel);
  const groups = [...byLabel].map(([label, types]): SupplyGroup => {
    const mine = groupHomes({ types }, shown);
    return {
      id: label,
      label,
      types,
      placeCount: new Set(mine.map(placeKey)).size,
      units: sumUnits(mine),
      minPriceKrw: sortedPrices(mine, basis)[0] ?? null,
      ...joinTexts([
        ...(entered.foldedLabels.has(label) ? [incomeTexts(label, types, hasIncome)] : []),
        ...(fallback?.foldedLabels.has(label) ? [incomeTexts(label, types, null)] : []),
      ]),
    };
  });
  return { homes: shown, groups: groups.toSorted(byGroup) };
}

type IncomeTexts = { note: string; incomeCondition: string };

/** 단지마다 남긴 줄이 다르면 안내를 모두 적고, 머리 이름은 입력한 소득을 따른다. */
const joinTexts = (texts: IncomeTexts[]): Pick<SupplyGroup, 'note' | 'incomeCondition'> =>
  texts.length
    ? {
        note: texts.map(({ note }) => note).join(' '),
        incomeCondition: texts[0].incomeCondition,
      }
    : { note: null };

/** 한쪽 소득의 줄만 남긴 묶음의 안내. 일부 단지만 소득으로 금액이 나뉘기도 한다. */
function incomeTexts(label: string, types: string[], hasIncome: boolean | null): IncomeTexts {
  const isWithIncome = showsIncome(label, hasIncome);
  const condition = isWithIncome ? '소득이 있을 때' : '소득이 없을 때';
  const isEntered = hasIncome !== null && labelClasses(label).includes(AssetClass.YOUTH);
  const text = isEntered
    ? `본인 ${condition} 금액이에요.`
    : `${condition} 금액이에요. 소득이 있으면 조금 더 비싸요.`;
  const named = types.filter((type) => (isWithIncome ? withIncome : withoutIncome).test(type));
  return named.length === types.length
    ? { note: text, incomeCondition: condition }
    : {
        note: `'${named.join("', '")}' 집은 ${text}`,
        incomeCondition: `일부는 ${condition}`,
      };
}

/** 신혼부부, 그다음 단지가 많은 순 */
function byGroup(a: SupplyGroup, b: SupplyGroup) {
  const rank = ({ label }: SupplyGroup) =>
    Number(!labelClasses(label).includes(AssetClass.NEWLYWED));
  return rank(a) - rank(b) || b.placeCount - a.placeCount;
}
