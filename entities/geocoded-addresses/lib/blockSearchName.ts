import { normalizeAddress } from './normalizeAddress.ts';

/** `A-5블록`, `H-1BL` */
const BLOCK = /(?<![A-Za-z0-9])([A-Za-z]+)-?(\d+)\s?(블록|블럭|BL)(?![A-Za-z0-9])/i;
/** 지도에 등록된 단지 이름에는 붙지 않는 공급 유형 */
const SUPPLY_TYPE =
  /\s(행복주택|국민임대주택|국민임대|영구임대주택|영구임대|통합공공임대주택|통합공공임대)$/;

/**
 * 공고의 단지 이름을 지도에 등록된 표기에 맞춘다. `수원당수 A-5블록 신혼희망타운 행복주택` →
 * `수원당수 A5블록 신혼희망타운`. 블록이 없으면 이름이 너무 넓어져 다른 단지가 잡히므로 null이다.
 */
export function blockSearchName(
  name: string,
): { query: string; isSameBlock: (placeName: string) => boolean } | null {
  const block = BLOCK.exec(name);
  if (!block) return null;
  const [written, letters, number, unit] = block;
  const samePlace = new RegExp(`(?<![A-Za-z0-9])${letters}-?${number}(블록|블럭|BL)`, 'i');
  return {
    query: normalizeAddress(name.replace(written, `${letters}${number}${unit}`)).replace(
      SUPPLY_TYPE,
      '',
    ),
    isSameBlock: (placeName) => samePlace.test(placeName.replace(/\s/g, '')),
  };
}
