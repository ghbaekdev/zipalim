import { MyhomeKind } from '../../../entities/housing-notices/model/types.ts';
import type { MapHome, MapListNotice, MapNotice, MapUnit } from '../model/types.ts';
import { describeMapNotice } from './describeMapNotice.ts';
import { pinLabel, pinName } from './pinText.ts';

/** 지도를 열 때 보낼 만큼만 남긴다. 주택형별 금액으로 만드는 글자는 여기서 미리 만든다. */
export function toMapListNotice(notice: MapNotice): MapListNotice {
  const types = notice.group?.types ?? null;
  return {
    ...notice,
    summary: describeMapNotice(notice),
    places: notice.places.map((place) => {
      const { name, address, position, approximate, station, units } = place;
      return {
        name,
        address,
        position,
        approximate,
        station,
        homes: toHomes(notice.kind, units),
        label: pinLabel(notice, place, types),
        accessibleName: pinName(notice, place, types),
      };
    }),
  };
}

function toHomes(kind: MyhomeKind, units: MapUnit[]): MapHome[] {
  const homes = units.map(({ exclusiveAreaM2, salePriceKrw, minSalePriceKrw }) =>
    // 분양가 필터는 분양 공고만 본다.
    kind === MyhomeKind.SALE
      ? { exclusiveAreaM2, salePriceKrw, minSalePriceKrw }
      : { exclusiveAreaM2, salePriceKrw: null },
  );
  return [...new Map(homes.map((home) => [JSON.stringify(home), home])).values()];
}
