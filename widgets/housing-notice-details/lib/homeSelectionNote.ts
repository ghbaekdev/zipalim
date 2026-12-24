import type {
  HousingDetail,
  HousingLocationUnit,
} from '@/entities/housing-notices/model/housingDetail';

type Amounts = Pick<HousingLocationUnit, 'depositKrw' | 'monthlyRentKrw' | 'salePriceKrw'>;

/** 금액을 하나라도 아는 집이 있는지 */
export const hasPricedHome = (places: { units: Amounts[] }[]) =>
  places.some(({ units }) =>
    units.some(({ depositKrw, monthlyRentKrw, salePriceKrw }) =>
      [depositKrw, monthlyRentKrw, salePriceKrw].some((amount) => amount !== null),
    ),
  );

/** 고를 집이 없는 공고의 안내. 금액을 아는 집이 있으면 null */
export function homeSelectionNote({ locations }: Pick<HousingDetail, 'locations'>): string | null {
  // 규격 2 이전에 정리한 상세에는 locations가 없다.
  return hasPricedHome(locations ?? []) ? null : '공고문에 집 목록이 없어요';
}
