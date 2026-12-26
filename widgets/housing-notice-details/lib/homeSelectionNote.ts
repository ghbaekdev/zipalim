import type { HousingDetail } from '@/entities/housing-notices/model/housingDetail';

import { hasPricedHome } from '../../../entities/housing-notices/lib/figureText.ts';
import { noticeBrief } from '../../../entities/housing-notices/lib/noticeBrief.ts';
import { HomeSelection } from '../../../entities/housing-notices/model/housingDetail.ts';

type Homes = Pick<HousingDetail, 'locations'>;
type Detail = Pick<HousingDetail, 'locations' | 'brief'>;

/** 공고에 적힌 집이 하나라도 있는지. 규격 2 이전에 정리한 상세에는 locations가 없다. */
export const listsHomes = ({ locations }: Homes) =>
  (locations ?? []).some(({ units }) => units.length > 0);

/** 집을 고르는 방식. 금액을 아는 집이 적혀 있으면 그 집을 보여주면 되므로 null */
export const homeSelectionOf = (detail: Detail): HomeSelection | null =>
  hasPricedHome(detail.locations ?? []) ? null : (noticeBrief(detail)?.homeSelection ?? null);

export type HomeSelectionNote = {
  /** 묶음 제목. 바꾸지 않으면 null */
  title: string | null;
  text: string;
};

/**
 * 금액을 보여줄 집이 없을 때의 안내. 금액을 아는 집이 있으면 null
 * showsDeposits: 같은 카드에서 보증금 비율마다 금액을 보여주는지
 */
export function homeSelectionNote(
  detail: Detail,
  { showsDeposits = false } = {},
): HomeSelectionNote | null {
  switch (homeSelectionOf(detail)) {
    case HomeSelection.FIND_OWN:
      return {
        // 지원 내용이 없으면 그 제목 아래에 답할 것이 없다.
        title: noticeBrief(detail)?.support.length ? '얼마나 지원받나요?' : null,
        text: '살 집은 신청자가 직접 구해요',
      };
    case HomeSelection.ASSIGNED_LATER:
      return { title: null, text: '집과 금액은 선정된 뒤 안내돼요' };
  }
  if (!listsHomes(detail)) return { title: null, text: '공고문에 집 목록이 없어요' };
  return showsDeposits || hasPricedHome(detail.locations)
    ? null
    : { title: null, text: '금액은 공고문에서 확인해 주세요' };
}

/** 시도 전체에서 모집하면 sigungus가 비어 있다. */
export type RecruitRegion = { sido: string; sigungus: string[] };

/** 모집 지역을 시도마다 묶는다. 시도 전체가 들어 있으면 시군구를 적지 않는다. */
export function recruitRegions(regions: HousingDetail['facts']['regions']): RecruitRegion[] {
  return [...Map.groupBy(regions, ({ sido }) => sido)].map(([sido, areas]) => {
    const sigungus = areas.flatMap(({ sigungu }) => sigungu ?? []);
    return { sido, sigungus: sigungus.length === areas.length ? sigungus : [] };
  });
}
