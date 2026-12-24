import type { HousingDetail } from '@/entities/housing-notices/model/housingDetail';

import { hasPricedHome } from '../../../entities/housing-notices/lib/figureText.ts';

type Homes = Pick<HousingDetail, 'locations'>;

/** 공고에 적힌 집이 하나라도 있는지. 규격 2 이전에 정리한 상세에는 locations가 없다. */
export const listsHomes = ({ locations }: Homes) =>
  (locations ?? []).some(({ units }) => units.length > 0);

/** 금액을 보여줄 집이 없을 때의 안내. 금액을 아는 집이 있으면 null */
export function homeSelectionNote(detail: Homes): string | null {
  if (!listsHomes(detail)) return '공고문에 집 목록이 없어요';
  return hasPricedHome(detail.locations) ? null : '금액은 공고문에서 확인해 주세요';
}
