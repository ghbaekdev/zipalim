import { noticePriceText } from '@/entities/housing-notices/lib/noticePriceText';
import { HousingTenure } from '@/entities/housing-notices/model/housingDetail';
import { MyhomeKind } from '@/entities/housing-notices/model/types';

import Button from '@/shared/ui/Button';

import { hasUnits } from '../lib/pinText';
import { type PlaceRow, placeRows } from '../lib/selectedPlaces';
import { ownStation } from '../lib/stationLabel';
import { APPLYHOME_KEY_PREFIX } from '../model/types';
import type { MapListNotice, MapListPlace, PlaceUnitsState } from '../model/types';
import PlaceUnitsStatus from './PlaceUnitsStatus';
import RentNoteLine from './RentNoteLine';
import StationLine from './StationLine';

type Props = {
  notice: Pick<MapListNotice, 'key' | 'href' | 'rentNote' | 'kind' | 'tenure' | 'listsLowestOnly'>;
  place: MapListPlace;
  /** 보여줄 공급 유형. null이면 모두 */
  types: string[] | null;
  units: PlaceUnitsState;
};

/** 카카오맵 링크 주소에서 쉼표는 값 구분자라 이름에서 뺀다. */
const linkName = (name: string) => encodeURIComponent(name.replaceAll(',', ' '));
const area = (value: number) => `${value.toLocaleString('ko-KR', { maximumFractionDigits: 2 })}㎡`;

/** 단지 한 곳의 주택형별 금액, 주소, 역, 길찾기. 접힌 시트에서도 보이게 금액을 먼저 둔다. */
export default function PlaceDetails({ notice, place, types, units }: Props) {
  const { position, approximate, sourcePage = null } = place;
  const station = ownStation(place);
  const rows = hasUnits(place) ? placeRows(place, types) : [];
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-3">
      <PlaceUnitsStatus units={units} rows={2} />
      {rows.length > 0 && (
        <ul aria-label="주택형별 금액" className="bg-hub-canvas rounded-2xl px-4">
          {rows.map((row) => (
            <li key={row.key} className="border-hub-line py-3 not-first:border-t">
              <p className="flex items-baseline justify-between gap-3 text-sm">
                <span className="min-w-0 font-bold break-words">{row.name}</span>
                <span className="text-hub-muted shrink-0 tabular-nums">
                  {sizeText(notice.kind, row)}
                </span>
              </p>
              <p className="mt-0.5 text-[0.9375rem] font-semibold tabular-nums">
                {priceText(notice, row) ?? '금액은 공고문에서 확인하세요'}
              </p>
            </li>
          ))}
        </ul>
      )}
      <RentNoteLine notice={notice} />
      <div>
        <p className="text-hub-muted text-[0.9375rem] leading-relaxed">{place.address}</p>
        {!position ? (
          <p className="text-hub-muted text-sm">지도에서 위치를 찾지 못했어요</p>
        ) : approximate ? (
          <p className="text-hub-muted text-sm">
            대략적인 위치예요. 정확한 위치는 공고문에서 확인하세요.
          </p>
        ) : (
          station && <StationLine station={station} className="mt-1.5" />
        )}
      </div>
      {rows.length > 0 && sourcePage !== null && (
        <p className="text-hub-muted text-[0.8125rem]">공고문 {sourcePage}쪽</p>
      )}
      {position && (
        <div className="flex gap-2 *:flex-1">
          {!approximate && (
            <KakaoLink
              label="길찾기"
              href={`https://map.kakao.com/link/to/${linkName(place.name)},${position.lat},${position.lng}`}
            />
          )}
          <KakaoLink
            label="로드뷰"
            href={`https://map.kakao.com/link/roadview/${position.lat},${position.lng}`}
          />
        </div>
      )}
    </div>
  );
}

function sizeText(kind: MyhomeKind, { exclusiveAreaM2, supplyAreaM2, count }: PlaceRow) {
  const sale = kind === MyhomeKind.SALE;
  return [
    exclusiveAreaM2 !== null
      ? `전용 ${area(exclusiveAreaM2)}`
      : supplyAreaM2 !== null && `공급 ${area(supplyAreaM2)}`,
    count !== null && `${count.toLocaleString('ko-KR')}${sale ? '세대' : '호'}`,
  ]
    .filter(Boolean)
    .join(' · ');
}

/** 분양가가 가장 낮은 금액만이면 '부터', 주택형마다 최고가만 아는 청약홈 공고면 '최고'를 붙인다. */
function priceText({ key, kind, tenure, listsLowestOnly }: Props['notice'], row: PlaceRow) {
  const sale = kind === MyhomeKind.SALE;
  const text = noticePriceText(sale ? HousingTenure.SALE : tenure, {}, [{ units: [row] }]);
  if (!text || !sale) return text;
  if (key.startsWith(APPLYHOME_KEY_PREFIX)) return `최고 ${text}`;
  return listsLowestOnly ? `${text}부터` : text;
}

function KakaoLink({ label, href }: { label: string; href: string }) {
  return (
    <Button
      asChild
      variant="secondary"
      className="inline-flex min-h-11 items-center justify-center rounded-xl px-4 text-[0.9375rem] font-semibold"
    >
      <a href={href} target="_blank" rel="noreferrer">
        {label}
        <span className="sr-only">(카카오맵, 새 탭)</span>
      </a>
    </Button>
  );
}
