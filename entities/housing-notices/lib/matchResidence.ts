import regions from '../../../data/regions.json' with { type: 'json' };
import { currentSido } from './currentSido.ts';

export const ResidenceMatch = { MATCH: 'match', DIFFERS: 'differs', MISSING: 'missing' } as const;
export type ResidenceMatch = (typeof ResidenceMatch)[keyof typeof ResidenceMatch];

type Home = { province: string | null; district: string | null };

const nationwide = /^(?:전국|국내)/;
const capitalArea = ['서울특별시', '경기도', '인천광역시'];

/** 서울특별시 → 서울, 충청남도 → 충남 */
export function shortProvince(province: string) {
  return province
    .replace(/(?:통합특별시|특별자치시|특별자치도|특별시|광역시)$/, '')
    .replace(/^(.).(.)도$/, '$1$2')
    .replace(/^(.{2})도$/, '$1');
}

/** 공고에 적힌 이름이 이 시도 전체를 가리키는지 */
function isProvince(name: string, province: string) {
  if (name === '수도권') return capitalArea.includes(province);
  const short = shortProvince(province);
  // '광주시'는 경기도 광주시일 수 있다.
  const names = short === '광주' ? [province] : [province, short, `${short}시`, `${short}도`];
  return names.includes(name);
}

/** 합친 시·도의 옛 이름은 그 안의 일부만 가리킨다. 전남광주에서 구는 모두 옛 광주광역시다. */
function formerDistricts(name: string, province: string) {
  if (currentSido(name) !== province) return null;
  const known: string[] = regions[province as keyof typeof regions] ?? [];
  if (name === '광주광역시') return known.filter((district) => district.endsWith('구'));
  if (name === '전라남도') return known.filter((district) => !district.endsWith('구'));
  return null;
}

/** 한 시도에만 있는 시군구 이름인지. '광주시'는 광주광역시를 가리킬 수 있어 뺀다. */
const isUniqueDistrict = (name: string) =>
  name !== '광주시' &&
  Object.values(regions).filter((names: string[]) => names.includes(name)).length === 1;

/**
 * 비교할 지역이 없으면 null. 시도 없이 적힌 시군구는 공고 지역과 시도가 같거나, 다른 시도에는 없는
 * 이름일 때만 맞다고 본다. 서울 공고도 '하남시'처럼 붙어 있는 시를 이름만 적는다.
 */
export function matchResidence(
  required: string[],
  { province, district }: Home,
  noticeSidos: string[],
): ResidenceMatch | null {
  const listed = required
    .map((region) => region.trim())
    .filter((region) => region && !nationwide.test(region));
  if (!listed.length) return null;
  if (!province) return ResidenceMatch.MISSING;
  // 내 시도 안에서 요구하는 시군구. 시도 전체면 null
  const districts = listed.flatMap((region) => {
    const [first, ...rest] = region.split(/[\s|]+/);
    const former = rest.length ? null : formerDistricts(first, province);
    if (former) return former;
    if (isProvince(currentSido(first), province)) return [rest.join(' ') || null];
    return !rest.length && (noticeSidos.includes(province) || isUniqueDistrict(first))
      ? [first]
      : [];
  });
  if (districts.some((name) => name === null || name === district)) return ResidenceMatch.MATCH;
  // 내 시도에 있는 시군구일 때만 답하면 맞을 수 있다.
  const known: string[] = regions[province as keyof typeof regions] ?? [];
  return !district && districts.some((name) => name && known.includes(name))
    ? ResidenceMatch.MISSING
    : ResidenceMatch.DIFFERS;
}
