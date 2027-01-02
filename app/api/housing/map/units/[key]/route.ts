import { toMapNotices } from '@/features/housing-map/lib/toMapNotices';
import type { MapPlaceUnits } from '@/features/housing-map/model/types';

import { getGeocodedAddresses } from '@/entities/geocoded-addresses/api/getGeocodedAddresses';
import { getHousingBriefs } from '@/entities/housing-notices/api/getHousingBriefs';
import { getHousingDetails } from '@/entities/housing-notices/api/getHousingDetails';
import { getHousingLocations } from '@/entities/housing-notices/api/getHousingLocations';
import { getMyhomeCatalog } from '@/entities/housing-notices/api/getMyhomeCatalog';
import { getSaleSnapshot } from '@/entities/sale-notices/api/getSaleSnapshot';

import { toErrorResponse } from '@/shared/lib/api/errorResponse';

import { requestTime } from '../../../../../_lib/requestTime';

/** 지도에서 고른 공고의 단지마다의 주택형별 금액. 순서는 지도 목록의 `places`와 같다. */
export async function GET(
  _request: Request,
  { params }: RouteContext<'/api/housing/map/units/[key]'>,
) {
  try {
    const { key } = await params;
    const now = await requestTime();
    const [catalog, facts, briefs, locations, snapshot, geocoded] = await Promise.all([
      getMyhomeCatalog(),
      getHousingDetails(),
      getHousingBriefs(),
      getHousingLocations(),
      getSaleSnapshot(),
      getGeocodedAddresses(),
    ]);
    const notice = toMapNotices({
      catalog: catalog?.notices ?? [],
      facts,
      briefs,
      locations,
      snapshot,
      geocoded,
      household: null,
      savedSlugs: [],
      now,
    }).find((item) => item.key === key);
    if (!notice) return Response.json({ error: '공고를 찾을 수 없어요.' }, { status: 404 });
    const places: MapPlaceUnits[] = notice.places.map(({ units, sourcePage }) => ({
      units,
      sourcePage,
    }));
    return Response.json(places);
  } catch (error) {
    return toErrorResponse(error);
  }
}
