import type { ConversionTerms } from '../../../entities/housing-notices/lib/convertRent';
import { formatKrw } from '../../../entities/housing-notices/lib/formatHousingFacts.ts';
import { withoutInternalTerms } from '../../../entities/housing-notices/lib/internalTerms.ts';
import type {
  HousingDetail,
  HousingLocation,
  HousingLocationUnit,
} from '../../../entities/housing-notices/model/housingDetail';
import { HousingTenure } from '../../../entities/housing-notices/model/housingDetail.ts';
import type { RentConversion, RentPlace, RentUnitOption } from '../model/rentConversion';
import { RentConversionKind } from '../model/rentConversion.ts';

/** 계산기에 필요한 값만 추린다. 보여줄 것이 없으면 null */
export function toRentConversion({
  facts,
  locations,
}: Pick<HousingDetail, 'facts' | 'locations'>): RentConversion | null {
  const { conversion } = facts;
  if (!conversion || facts.tenure !== HousingTenure.MONTHLY) return null;
  const { allowed, increase, decrease, stepKrw } = conversion;
  // 검사가 생기기 전에 게시한 상세에는 규격의 이름이 섞인 문장이 있다.
  const notes = withoutInternalTerms(conversion.notes);
  if (!allowed) return { kind: RentConversionKind.BLOCKED, notes };
  // 규격 2 이전에 정리한 상세에는 locations가 없다.
  const places = toPlaces(locations ?? []);
  if (!places.length) return null;
  return {
    kind: increase || decrease ? RentConversionKind.CALCULATOR : RentConversionKind.MANUAL,
    terms: { increase, decrease, stepKrw },
    places,
    notes,
  };
}

/** 직접 입력한 이율. 공고의 한도를 모르므로 월세가 0원이 되기 전까지만 올린다. */
export function manualTerms(ratePercent: number): ConversionTerms {
  return { increase: { ratePercent, maxRentShare: 1 }, decrease: null, stepKrw: null };
}

/** 계산기에서 고를 주택형. 보증금이나 월세를 모르면 null */
export function toUnitOption(unit: HousingLocationUnit): RentUnitOption | null {
  const { depositKrw, monthlyRentKrw, minDepositKrw = null, maxDepositKrw = null } = unit;
  if (!depositKrw || !monthlyRentKrw) return null;
  const label = `${unit.supplyType} ${unit.houseType}`;
  const amounts = { depositKrw, monthlyRentKrw, minDepositKrw, maxDepositKrw };
  return { key: JSON.stringify([label, ...Object.values(amounts)]), label, ...amounts };
}

function toPlaces(locations: HousingLocation[]): RentPlace[] {
  const places = new Map<string, Map<string, RentUnitOption>>();
  for (const { name, units } of locations)
    for (const unit of units) {
      const option = toUnitOption(unit);
      if (!option) continue;
      const options = places.get(name) ?? new Map<string, RentUnitOption>();
      places.set(name, options.set(option.key, option));
    }
  return [...places].map(([name, options]) => ({
    name,
    units: distinguish([...options.values()]),
  }));
}

/** 이름이 같은 주택형이 여럿이면 금액을 붙여 고를 수 있게 한다. */
function distinguish(units: RentUnitOption[]) {
  return units.map((unit) =>
    units.filter(({ label }) => label === unit.label).length > 1
      ? {
          ...unit,
          label: `${unit.label} · 보증금 ${formatKrw(unit.depositKrw)} / 월 ${formatKrw(unit.monthlyRentKrw)}`,
        }
      : unit,
  );
}
