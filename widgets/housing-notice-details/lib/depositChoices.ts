import type { NoticePlace } from '@/entities/housing-notices/lib/mergeTieredUnits';
import type { DepositOption, HousingDetail } from '@/entities/housing-notices/model/housingDetail';

import { mergeTieredUnits } from '../../../entities/housing-notices/lib/mergeTieredUnits.ts';
import { noticeBrief } from '../../../entities/housing-notices/lib/noticeBrief.ts';

export type DepositRow = {
  supplyType: string;
  houseType: string;
  exclusiveAreaM2: number | null;
  /** 모르거나, 합계가 모집 호수를 넘거나, 같은 집을 소득 구간마다 푼 줄이면 null */
  count: number | null;
  depositKrw: number | null;
  monthlyRentKrw: number | null;
  /** 이 비율의 금액을 확실히 알 수 없어 공고의 기본 금액을 적었는지. 적을 금액이 없으면 false */
  basic: boolean;
};

export type DepositChoice = {
  percent: number;
  rows: DepositRow[];
  /** rows를 단지마다 나눈 것. 브라우저에서 다시 묶지 않게 서버에서 만든다. */
  places: { name: string; rows: DepositRow[] }[];
};

type Home = Omit<DepositRow, 'basic'>;

/** 공고에 적힌 보증금 비율마다 모든 집의 금액. 비율이 낮은 순이고, 고를 비율이나 집이 없으면 비어 있다. */
export function depositChoices(
  options: DepositOption[],
  places: NoticePlace[],
  recruitUnits: number | null = null,
): DepositChoice[] {
  const homes = homesOf(places);
  const percents = [...new Set(options.map(({ percent }) => percent))].toSorted((a, b) => a - b);
  if (percents.length < 2 || !homes.length) return [];
  // 같은 집이 두 번 적혀 합계가 모집 호수를 넘으면 집마다의 호수도 믿지 않는다.
  const listed = places
    .flatMap(({ units }) => units)
    .reduce((sum, { count }) => sum + (count ?? 0), 0);
  const counted = recruitUnits === null || listed <= recruitUnits;
  const toRow = (home: Home, percent: number): DepositRow => {
    const option = optionFor(home, percent, options, homes);
    return {
      ...home,
      count: counted ? home.count : null,
      ...(option && { depositKrw: option.depositKrw, monthlyRentKrw: option.monthlyRentKrw }),
      basic: option === null && hasAmount(home),
    };
  };
  return percents.map((percent) => {
    const groups = places.flatMap((place) => {
      const rows = homesOf([place]).map((home) => toRow(home, percent));
      return rows.length ? [{ name: place.name, rows }] : [];
    });
    return { percent, rows: groups.flatMap(({ rows }) => rows), places: groups };
  });
}

/** 집에 적힌 기본 금액의 비율. 금액을 아는 모든 집이 한 비율과 맞지 않으면 null */
export function basicDepositPercent(
  options: DepositOption[],
  places: NoticePlace[],
): number | null {
  const homes = homesOf(places);
  const priced = homes.filter(hasAmount);
  if (!priced.length) return null;
  const matched = options.find(({ percent }) =>
    priced.every((home) => {
      const option = optionFor(home, percent, options, homes);
      return option !== null && sameAmounts(option, home);
    }),
  );
  return matched?.percent ?? null;
}

/** 공고 상세에서 고르게 할 보증금 비율. 고를 것이 없으면 비어 있다. */
export function noticeDepositChoices(
  detail: Pick<HousingDetail, 'brief' | 'locations' | 'facts'>,
): DepositChoice[] {
  return depositChoices(
    noticeBrief(detail)?.depositOptions ?? [],
    // 규격 2 이전에 정리한 상세에는 locations가 없다.
    mergeTieredUnits(detail.locations ?? []),
    detail.facts.recruitUnits,
  );
}

/** 소득 구간으로 합친 집은 구간마다 한 줄로 푼다. */
function homesOf(places: NoticePlace[]): Home[] {
  return places.flatMap(({ units }) =>
    units.flatMap((unit) =>
      (unit.tiers.length ? unit.tiers : [unit]).map(
        ({ supplyType, depositKrw, monthlyRentKrw }) => ({
          supplyType,
          houseType: unit.houseType,
          exclusiveAreaM2: unit.exclusiveAreaM2,
          count: unit.tiers.length ? null : unit.count,
          depositKrw,
          monthlyRentKrw,
        }),
      ),
    ),
  );
}

/** 공급 유형과 주택형이 모두 같은 선택지. 집이나 금액을 하나로 정할 수 없으면 null */
function optionFor(home: Home, percent: number, options: DepositOption[], homes: Home[]) {
  const isSameHome = ({ supplyType, houseType }: Pick<Home, 'supplyType' | 'houseType'>) =>
    supplyType === home.supplyType && houseType === home.houseType;
  if (homes.some((other) => isSameHome(other) && !sameAmounts(other, home))) return null;
  const [option, ...others] = options.filter(
    (item) => item.percent === percent && isSameHome(item),
  );
  return option && others.every((other) => sameAmounts(other, option)) ? option : null;
}

type Amounts = Pick<Home, 'depositKrw' | 'monthlyRentKrw'>;

const hasAmount = ({ depositKrw, monthlyRentKrw }: Amounts) =>
  depositKrw !== null || monthlyRentKrw !== null;

const sameAmounts = (a: Amounts, b: Amounts) =>
  a.depositKrw === b.depositKrw && a.monthlyRentKrw === b.monthlyRentKrw;
