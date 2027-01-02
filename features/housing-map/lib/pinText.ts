import { payingRows } from '../../../entities/housing-notices/lib/figureText.ts';
import { formatKrw } from '../../../entities/housing-notices/lib/formatHousingFacts.ts';
import { noticePriceText } from '../../../entities/housing-notices/lib/noticePriceText.ts';
import { HousingTenure } from '../../../entities/housing-notices/model/housingDetail.ts';
import { MyhomeKind } from '../../../entities/housing-notices/model/types.ts';
import type { MapListPlace, MapNotice, MapPlace, MapUnit } from '../model/types.ts';

const MANWON = 10_000;
const EOK = 100_000_000;
/** 핀에 이름을 쓸 때의 글자 수 */
const NAME_LENGTH = 10;

/** 핀에 쓰는 짧은 금액. 3억 2,400만 → '3.2억', 5,000만 → '5,000만' */
export function shortKrw(krw: number) {
  if (krw < EOK) return `${Math.floor(krw / MANWON).toLocaleString('ko-KR')}만`;
  return `${Math.floor(krw / (EOK / 10)) / 10}억`;
}

/** 고른 유형의 집만. types가 null이거나 이 단지에 그 유형이 없으면 모두 */
export function unitsOf(place: Pick<MapPlace, 'units'>, types: string[] | null): MapUnit[] {
  const own = types && place.units.filter(({ supplyType }) => types.includes(supplyType));
  return own?.length ? own : place.units;
}

export function unitCount(units: MapUnit[]) {
  const counts = units.flatMap(({ count }) => (count === null ? [] : [count]));
  return counts.length ? counts.reduce((sum, count) => sum + count, 0) : null;
}

/** 주택형을 받았는지. 받기 전에는 서버가 만들어 보낸 글자를 쓴다. */
export const hasUnits = (place: MapListPlace): place is MapListPlace & MapPlace =>
  place.units !== undefined;

type Key = 'depositKrw' | 'salePriceKrw';

/** 가장 낮은 금액. 금액이 여럿이면 '~'를 붙인다. 모르면 null */
function lowest(units: MapUnit[], key: Key, from = false) {
  const known = units.flatMap((unit) => unit[key] ?? []);
  if (!known.length) return null;
  const min = Math.min(...known);
  const more = from || known.length < units.length || known.some((value) => value !== min);
  return { krw: min, text: `${shortKrw(min)}${more ? '~' : ''}` };
}

type PricedNotice = Pick<MapNotice, 'kind' | 'tenure' | 'listsLowestOnly' | 'minSalePriceKrw'>;

/** 단지의 집들. 청약홈 분양은 집에 최고가만 있어 공고의 최저가를 한 줄 더한다. */
function pricedUnits({ minSalePriceKrw }: PricedNotice, units: MapUnit[]) {
  const [first] = units;
  return minSalePriceKrw && first ? [...units, { ...first, salePriceKrw: minSalePriceKrw }] : units;
}

type RentPair = { depositKrw: number; monthlyRentKrw: number };

/**
 * 보증금이 가장 낮은 집의 보증금과 월세. 보증금과 월세의 최저를 따로 고르면 없는 조합이 되므로 같은 집에서 짝을 맞춘다.
 * 월세가 없는 전세형이 섞이면 월세를 내는 집에서 고른다. 보증금이 같으면 월세가 낮은 집이다. 둘 다 아는 집이 없으면 null
 */
export function rentPair(units: MapUnit[]): (RentPair & { more: boolean }) | null {
  const pairs = payingRows(units).flatMap(({ depositKrw, monthlyRentKrw }) =>
    depositKrw === null || monthlyRentKrw === null ? [] : [{ depositKrw, monthlyRentKrw }],
  );
  const [first] = pairs.toSorted(
    (a, b) => a.depositKrw - b.depositKrw || a.monthlyRentKrw - b.monthlyRentKrw,
  );
  if (!first) return null;
  const same = (pair: RentPair) =>
    pair.depositKrw === first.depositKrw && pair.monthlyRentKrw === first.monthlyRentKrw;
  return { ...first, more: pairs.length < units.length || !pairs.every(same) };
}

/** 핀의 글자. '1억/41만~', '전세 3.2억', '분양 5.1억~'. 금액을 모르면 짧은 이름 */
export function pinLabel(notice: PricedNotice, place: MapPlace, types: string[] | null) {
  const units = unitsOf(place, types);
  if (notice.kind === MyhomeKind.SALE) {
    const sale = lowest(pricedUnits(notice, units), 'salePriceKrw', notice.listsLowestOnly);
    if (sale) return `분양 ${sale.text}`;
  } else {
    const deposit = lowest(units, 'depositKrw');
    // 전세형도 월세를 받으면 보증금과 월세를 함께 적는다.
    const pair = rentPair(units);
    if (pair && pair.monthlyRentKrw > 0) {
      const { depositKrw, monthlyRentKrw, more } = pair;
      return `${shortKrw(depositKrw)}/${shortKrw(monthlyRentKrw)}${more ? '~' : ''}`;
    }
    if (notice.tenure === HousingTenure.JEONSE && deposit) return `전세 ${deposit.text}`;
    // 보증금이나 월세를 모르면 짝을 만들지 않고 아는 값의 이름을 적는다.
    if (deposit) return `보증금 ${deposit.text}`;
    const rents = units.flatMap(({ monthlyRentKrw }) => monthlyRentKrw || []);
    if (rents.length) return `월세 ${shortKrw(Math.min(...rents))}${units.length > 1 ? '~' : ''}`;
  }
  const name = place.name || place.address;
  return name.length > NAME_LENGTH ? `${name.slice(0, NAME_LENGTH)}…` : name;
}

/** 화면 읽기 도구가 읽는 핀 이름. '마포더클래시, 보증금 1억 143만원 · 월세 41만 4,000원, 10호' */
export function pinName(notice: PricedNotice, place: MapPlace, types: string[] | null) {
  const units = unitsOf(place, types);
  const sale = notice.kind === MyhomeKind.SALE;
  const tenure = sale ? HousingTenure.SALE : notice.tenure;
  const count = unitCount(units);
  const rent = tenure === HousingTenure.SALE ? null : rentPair(units);
  const pair = rent && rent.monthlyRentKrw > 0 ? rent : null;
  return [
    place.name || place.address,
    pair
      ? `보증금 ${formatKrw(pair.depositKrw)} · 월세 ${formatKrw(pair.monthlyRentKrw)}${pair.more ? '부터' : ''}`
      : noticePriceText(tenure, {}, [{ units: pricedUnits(notice, units) }]),
    count !== null && `${count.toLocaleString('ko-KR')}${sale ? '세대' : '호'}`,
  ]
    .filter(Boolean)
    .join(', ');
}

/** 고른 유형의 핀 글자. 주택형을 받기 전에는 처음 보낸 글자 */
export const placeLabel = (notice: PricedNotice, place: MapListPlace, types: string[] | null) =>
  hasUnits(place) ? pinLabel(notice, place, types) : place.label;

export const placeName = (notice: PricedNotice, place: MapListPlace, types: string[] | null) =>
  hasUnits(place) ? pinName(notice, place, types) : place.accessibleName;
