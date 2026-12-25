import type { SupplyTrack } from '@/entities/housing-notices/model/housingDetail';

type TrackUnits = Pick<SupplyTrack, 'name' | 'units'>;

/** 유형마다 적을 모집 수. 여러 유형이 한 합계를 되풀이하면 합친 수라고 알린다. 모르면 null */
export function trackUnitTexts(
  tracks: TrackUnits[],
  /** 공고 전체의 모집 수 */
  recruitUnits: number | null,
  /** '세대'나 '호' */
  unit: string,
): (string | null)[] {
  const shared = sharedTotal(tracks, recruitUnits);
  const sharing = tracks.filter(({ units }) => units === shared);
  const isByArea = sharing.every(({ name }) => name.includes('㎡'));
  const count = isByArea
    ? `${sharing.length === 2 ? '두' : `${sharing.length}개`} 면적`
    : `${sharing.length}개 유형`;
  return tracks.map(({ units }) => {
    if (units === null) return null;
    const text = `${units.toLocaleString('ko-KR')}${unit}`;
    return units === shared ? `${count} 합쳐 ${text}` : text;
  });
}

/**
 * 같은 수를 적은 유형들을 한 번만 세어야 전체 모집 수와 맞으면 그 수. 우연히 같은 수일 수 있어
 * 전체로 확인되지 않거나 그런 수가 둘 이상이면 null
 */
function sharedTotal(tracks: TrackUnits[], recruitUnits: number | null) {
  const known = tracks.flatMap(({ units }) => (units === null ? [] : [units]));
  if (recruitUnits === null || known.length !== tracks.length) return null;
  const excess = known.reduce((sum, units) => sum + units, 0) - recruitUnits;
  const matches = [...new Set(known)].filter((units) => {
    const repeats = known.filter((other) => other === units).length - 1;
    return repeats > 0 && units * repeats === excess;
  });
  return matches.length === 1 ? matches[0] : null;
}
