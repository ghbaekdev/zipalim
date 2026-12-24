import type { GeocodedAddress } from '@/entities/geocoded-addresses/model/types';
import type { NoticePlace } from '@/entities/housing-notices/lib/mergeTieredUnits';
import type { HousingLocation } from '@/entities/housing-notices/model/housingDetail';

import { normalizeAddress } from '../../../entities/geocoded-addresses/lib/normalizeAddress.ts';
import { toMapPlace } from '../../housing-map/lib/toMapPlace.ts';
import type { FinderHome } from '../model/homeFinder';

/** 공고의 단지·주택형 줄을 집 목록으로 만든다. 주소 사전이 비어 있으면 역 없이 만든다. */
export function toFinderHomes(places: NoticePlace[], geocoded: GeocodedAddress[]): FinderHome[] {
  const dictionary = new Map(geocoded.map((entry) => [normalizeAddress(entry.address), entry]));
  const regionName = regionNames(places);
  const homes = new Map<string, FinderHome>();
  for (const { name, address, units } of places) {
    const { station } = toMapPlace(
      { name, address, units: [], sourcePage: null },
      dictionary.get(normalizeAddress(address)),
    );
    for (const { supplyType, count, ...unit } of units) {
      const { exclusiveAreaM2, depositKrw, monthlyRentKrw, tiers } = unit;
      const amounts = { exclusiveAreaM2, depositKrw, monthlyRentKrw, tiers };
      const key = JSON.stringify([name, address, ...Object.values(amounts)]);
      const home = homes.get(key) ?? {
        key,
        name,
        address,
        region: regionName(address),
        ...amounts,
        station,
        supplies: [],
      };
      homes.set(key, home);
      const supply = home.supplies.find(({ type }) => type === supplyType);
      if (!supply) home.supplies.push({ type: supplyType, count });
      else supply.count = supply.count === null || count === null ? null : supply.count + count;
    }
  }
  return [...homes.values()];
}

/** 주소의 시도와 시군구. 세종처럼 시군구가 없으면 시도만 있다. */
function splitRegion(address: string) {
  const [sido = '', second = ''] = normalizeAddress(address).split(' ');
  return { sido, sigungu: /[시군구]$/.test(second) ? second : null };
}

function regionNames(locations: Pick<HousingLocation, 'address'>[]) {
  const sidos = new Map<string, Set<string>>();
  for (const { address } of locations) {
    const { sido, sigungu } = splitRegion(address);
    if (sigungu) sidos.set(sigungu, (sidos.get(sigungu) ?? new Set()).add(sido));
  }
  return (address: string) => {
    const { sido, sigungu } = splitRegion(address);
    if (!sigungu) return sido;
    return (sidos.get(sigungu)?.size ?? 0) > 1 ? `${sido} ${sigungu}` : sigungu;
  };
}
