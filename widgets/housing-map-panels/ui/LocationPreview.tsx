import { MapPinned } from 'lucide-react';
import Link from 'next/link';

import { placesBounds } from '@/features/housing-map/lib/mapBounds';
import { ownStation } from '@/features/housing-map/lib/stationLabel';
import type { MapPlace } from '@/features/housing-map/model/types';
import StationLine from '@/features/housing-map/ui/StationLine';

import { type MapPoint, MapPointTone } from '@/shared/lib/kakao/mapPoint';
import Button from '@/shared/ui/Button';
import KakaoMap from '@/shared/ui/KakaoMap';

type Props = {
  /** 좌표가 하나 이상 있는 공고의 주소 전부. 공고에 적힌 순서 */
  places: MapPlace[];
  /** 지도 화면이 이 공고를 보여줄 때만 준다. 없으면 "지도에서 보기"를 뺀다. */
  mapHref?: string;
  /** 카카오 JavaScript 키. 없으면 지도 없이 주소(와 버튼)만 보인다. */
  appKey: string | undefined;
};

/** 공고 상세의 "주택 위치". 움직이지 않는 낮은 지도에 공고의 핀을 모두 찍고, 지도에 있는 공고면 지도 화면으로 보낸다. */
export default function LocationPreview({ places, mapHref, appKey }: Props) {
  const [first] = places;
  const others = places.length - 1;
  // 이름과 주소를 적은 첫 집의 역만 적는다.
  const station = ownStation(first);
  // 지도를 그리지 않으면 점선 핀도 없다.
  const approximate =
    Boolean(appKey) && places.some((place) => place.position && place.approximate);
  const points: MapPoint[] = places.flatMap((place, index) =>
    place.position
      ? [
          {
            id: `${index}`,
            position: place.position,
            label: place.name,
            tone: MapPointTone.DEFAULT,
            approximate: place.approximate,
            accessibleName: place.name,
          },
        ]
      : [],
  );

  return (
    <div
      role="group"
      aria-labelledby="location-preview-heading"
      className="bg-hub-canvas overflow-hidden rounded-2xl sm:grid sm:grid-cols-2 sm:grid-rows-[1fr_auto]"
    >
      <div className="px-4 pt-4 pb-3 sm:px-6 sm:pt-5">
        <h3 id="location-preview-heading" className="text-hub-muted text-[13px] font-semibold">
          주택 위치
        </h3>
        <p className="mt-1 font-bold">{first.name}</p>
        <p className="text-hub-muted text-sm">
          {first.address}
          {others > 0 && <span className="tabular-nums"> 외 {others}곳</span>}
        </p>
        {station && <StationLine station={station} className="mt-2" />}
      </div>
      {appKey && (
        // 미리보기 지도는 누르거나 옮길 수 없다. 핀은 초점을 받지 않고, 실패해도 다시 시도 버튼이 없다.
        <KakaoMap
          appKey={appKey}
          points={points}
          fitTo={placesBounds(places)}
          interactive={false}
          className="h-40 sm:col-start-2 sm:row-span-2 sm:row-start-1 sm:h-full sm:min-h-60"
        />
      )}
      {(approximate || mapHref) && (
        <div className="space-y-3 p-4 sm:px-6 sm:pb-5">
          {approximate && (
            <p className="text-hub-muted text-sm">
              {places.length > 1 ? '점선 핀은 대략적인 위치예요.' : '대략적인 위치예요.'} 정확한
              위치는 공고문에서 확인하세요.
            </p>
          )}
          {mapHref && (
            <Button
              asChild
              variant="secondary"
              className="hover:bg-hub-card-hover flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-white px-4 text-sm font-semibold"
            >
              <Link href={mapHref}>
                <MapPinned aria-hidden="true" className="size-4" />
                <span>
                  지도에서 보기 · 주소 <span className="tabular-nums">{places.length}곳</span>
                </span>
              </Link>
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
