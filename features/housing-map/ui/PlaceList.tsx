import { MyhomeKind } from '@/entities/housing-notices/model/types';

import Select, { SelectItem } from '@/shared/ui/Select';

import { formatDistance } from '../lib/describeMapNotice';
import { hasUnits, placeLabel, unitCount, unitsOf } from '../lib/pinText';
import { PlaceSort, sortPlaces } from '../lib/selectedPlaces';
import { ownStation } from '../lib/stationLabel';
import type { MapListNotice, PlaceUnitsState } from '../model/types';
import PlaceUnitsStatus from './PlaceUnitsStatus';
import RentNoteLine from './RentNoteLine';

type Props = {
  notice: MapListNotice;
  /** 보여줄 단지의 순번 */
  places: number[];
  /** 보여줄 공급 유형. null이면 모두 */
  types: string[] | null;
  units: PlaceUnitsState;
  sort: PlaceSort;
  onSortChange: (sort: PlaceSort) => void;
  onSelect: (place: number) => void;
};

/** 고른 공고의 단지 목록. 줄을 누르면 단지 카드로 바뀐다. */
export default function PlaceList({
  notice,
  places,
  types,
  units,
  sort,
  onSortChange,
  onSelect,
}: Props) {
  const sale = notice.kind === MyhomeKind.SALE;
  const { group } = notice;
  return (
    <section aria-labelledby="map-notice-places">
      <div className="flex items-center justify-between gap-2">
        <h3 id="map-notice-places" className="text-[1.0625rem] font-extrabold tracking-[-0.02em]">
          {types && group ? `${group.label} 집` : '단지'}{' '}
          <span className="tabular-nums">{places.length}곳</span>
        </h3>
        <Select
          aria-label="단지 정렬"
          appearance="custom"
          className="text-hub-muted hover:bg-hub-filter-surface -mr-2 min-h-11 shrink-0 rounded-xl px-2 text-sm font-semibold [&_svg]:size-3"
          value={sort}
          onValueChange={(value) => onSortChange(value as PlaceSort)}
        >
          {[
            <SelectItem key={PlaceSort.DEPOSIT} value={PlaceSort.DEPOSIT}>
              {sale ? '분양가 낮은순' : '보증금 낮은순'}
            </SelectItem>,
            ...(sale
              ? []
              : [
                  <SelectItem key={PlaceSort.RENT} value={PlaceSort.RENT}>
                    월세 낮은순
                  </SelectItem>,
                ]),
            <SelectItem key={PlaceSort.STATION} value={PlaceSort.STATION}>
              역 가까운순
            </SelectItem>,
          ]}
        </Select>
      </div>
      <RentNoteLine notice={notice} />
      <PlaceUnitsStatus units={units} rows={4} />
      {/* 금액으로 정렬하므로 금액을 받을 때까지 기다린다. */}
      <ul hidden={units.loading} className="divide-hub-canvas -mx-3 divide-y">
        {sortPlaces(notice, places, types, sort).map((index) => {
          const item = notice.places[index];
          const station = ownStation(item);
          const count = hasUnits(item) ? unitCount(unitsOf(item, types)) : null;
          const meta = [
            station && `${station.name} 직선 ${formatDistance(station.distanceM)}`,
            count !== null && `${count.toLocaleString('ko-KR')}${sale ? '세대' : '호'}`,
            !item.position && '위치 없음',
          ].filter(Boolean);
          const label = placeLabel(notice, item, types);
          return (
            <li key={index}>
              <button
                type="button"
                data-place={index}
                onClick={() => onSelect(index)}
                className="hover:bg-hub-card-hover flex min-h-15 w-full cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left focus-visible:-outline-offset-2"
              >
                <span className="min-w-0">
                  <span className="block truncate text-[0.9375rem] font-bold">
                    {item.name || item.address}
                  </span>
                  {meta.length > 0 && (
                    <span className="text-hub-muted mt-0.5 block text-[0.8125rem] tabular-nums">
                      {meta.join(' · ')}
                    </span>
                  )}
                </span>
                {/* 금액을 모르면 핀에는 이름이 나온다. 이름은 왼쪽에 이미 있다. */}
                {/\d(만|억)/.test(label) && (
                  <span className="shrink-0 text-sm font-bold tabular-nums">{label}</span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
