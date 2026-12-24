import { matchNoticeRegions } from '../../../entities/housing-notices/lib/matchNoticeRegions.ts';
import type { FinderHome } from '../model/homeFinder';

/** 희망 지역에 있는 집들의 지역 이름 */
export function preferredRegions(
  homes: Pick<FinderHome, 'address' | 'region'>[],
  desiredRegions: string[],
): string[] {
  const inDesired = homes.filter(
    ({ address }) => matchNoticeRegions(desiredRegions, [address]).matched.length > 0,
  );
  return [...new Set(inDesired.map(({ region }) => region))];
}
