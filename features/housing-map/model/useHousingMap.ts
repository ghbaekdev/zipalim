'use client';

import { useState } from 'react';

import { inBounds } from '@/shared/lib/geo/bounds';
import type { Bounds } from '@/shared/lib/geo/bounds';

import { filterMapNotices } from '../lib/filterMapNotices';
import { placesBounds } from '../lib/mapBounds';
import { resolveSelection, toMapSearch } from '../lib/mapSearchParams';
import type { MapFilters, MapSelection } from '../lib/mapSearchParams';
import { selectedPlaces } from '../lib/selectedPlaces';
import { MapSort, sortMapResults } from '../lib/sortMapResults';
import type { MapNotice } from './types';

type Initial = { filters: MapFilters; selection: MapSelection; fitTo: Bounds | null };

/** 지도 범위를 옮겨 달라는 요청. 같은 범위로 다시 옮길 때도 request가 바뀐다. */
type MapFit = { bounds: Bounds | null; request: number };

const MAP_PATH = '/map';
const EPSILON = 1e-9;

function sameBounds(a: Bounds | null, b: Bounds | null) {
  if (!a || !b) return a === b;
  return (
    Math.abs(a.south - b.south) < EPSILON &&
    Math.abs(a.west - b.west) < EPSILON &&
    Math.abs(a.north - b.north) < EPSILON &&
    Math.abs(a.east - b.east) < EPSILON
  );
}

/** 좁은 화면에서는 단지 카드가 지도의 아래쪽 절반 가까이를 가린다. */
function visiblePart(bounds: Bounds): Bounds {
  if (!window.matchMedia('(max-width: 767px)').matches) return bounds;
  return { ...bounds, south: (bounds.south + bounds.north) / 2 };
}

/** 주소가 가리키는 단지가 먼저 보여줄 묶음에 없는지 */
function isOutsideGroup(notices: MapNotice[], selection: MapSelection) {
  const found = resolveSelection(notices, selection);
  const group = found?.notice.group;
  return Boolean(group && found.place !== null && !group.places.includes(found.place));
}

/**
 * 지도 화면의 상태. 필터와 고른 공고·주소는 주소의 검색 파라미터에 함께 적고,
 * 지도 범위와 "이 지역에서 다시 찾기"로 정한 목록 범위는 이 훅의 상태에만 둔다.
 */
export function useHousingMap(notices: MapNotice[], initial: Initial) {
  const [filters, setFilterState] = useState(initial.filters);
  const [selection, setSelection] = useState(initial.selection);
  /** 고른 공고의 단지를 묶음과 상관없이 모두 보여줄지 */
  const [showsAll, setShowsAllState] = useState(() => isOutsideGroup(notices, initial.selection));
  const [sort, setSort] = useState<MapSort>(MapSort.DEADLINE);
  const [hovered, setHovered] = useState<string | null>(null);
  const [fit, setFit] = useState<MapFit>({ bounds: initial.fitTo, request: 0 });
  /** 지도가 마지막으로 알려 준 범위. 지도를 못 불러왔으면 null이다. */
  const [mapBounds, setMapBounds] = useState<Bounds | null>(null);
  /** 목록에 쓰는 범위. null이면 범위를 보지 않는다. */
  const [searchBounds, setSearchBounds] = useState<Bounds | null>(null);
  const [pendingBounds, setPendingBounds] = useState<Bounds | null>(null);
  /** 다음에 지도가 멈춘 범위를 목록 범위로 바로 쓴다(처음 열 때, 지역을 바꿀 때). */
  const [followNext, setFollowNext] = useState(true);

  const selected = resolveSelection(notices, selection);
  /** 고른 공고에서 보여줄 단지의 순번 */
  const shownPlaces = selected ? selectedPlaces(selected.notice, showsAll, filters) : [];
  const matching = filterMapNotices(notices, filters, null);
  const results = sortMapResults(
    searchBounds ? filterMapNotices(notices, filters, searchBounds) : matching,
    sort,
  );

  function writeUrl(nextFilters: MapFilters, nextSelection: MapSelection) {
    const search = toMapSearch(nextFilters, nextSelection);
    // 서버 컴포넌트를 다시 받지 않도록 Next.js가 지원하는 history API로 주소만 바꾼다.
    window.history.replaceState(null, '', search.size ? `${MAP_PATH}?${search}` : MAP_PATH);
  }

  function moveMap(bounds: Bounds | null) {
    setFit((current) => ({ bounds, request: current.request + 1 }));
  }

  function setFilters(next: MapFilters) {
    setFilterState(next);
    writeUrl(next, selection);
    const regionsChanged = next.regions.join(',') !== filters.regions.join(',');
    if (!regionsChanged || !next.regions.length) return;
    // 지역을 고르면 그 지역 공고의 주소들로 지도를 옮기고 목록 범위도 그 범위로 잡는다.
    const bounds = placesBounds(
      filterMapNotices(notices, next, null).flatMap(({ notice, places }) =>
        places.map((index) => notice.places[index]),
      ),
    );
    if (!bounds) return;
    setPendingBounds(null);
    // 지도를 못 불러왔으면 목록은 범위 없이 둔다.
    if (mapBounds) {
      setSearchBounds(bounds);
      setFollowNext(true);
    }
    moveMap(bounds);
  }

  /** key가 null이면 목록으로 돌아간다. 다른 공고를 고르면 그 공고의 주소들로 지도를 옮긴다. */
  function select(key: string | null, place: number | null = null) {
    const next = { notice: key, place };
    setSelection(next);
    writeUrl(filters, next);
    if (!key) return;
    const notice = notices.find((item) => item.key === key);
    if (!notice) return;
    if (key === selected?.notice.key) {
      if (place === null) {
        fitPlaces(notice, showsAll);
        return;
      }
      // 목록에서 고른 단지가 보이지 않으면 그곳으로 옮긴다.
      const position = notice.places[place]?.position;
      if (position && mapBounds && !inBounds(position, visiblePart(mapBounds))) moveTo(position);
      return;
    }
    const all = isOutsideGroup(notices, next);
    setShowsAllState(all);
    fitPlaces(notice, all);
  }

  function setShowsAll(all: boolean) {
    if (!selected) return;
    setShowsAllState(all);
    // 묶음 밖의 단지를 고른 채 묶음으로 돌아가면 고른 단지를 푼다.
    if (!all && isOutsideGroup(notices, selection)) {
      const next = { notice: selected.notice.key, place: null };
      setSelection(next);
      writeUrl(filters, next);
    }
    fitPlaces(selected.notice, all);
  }

  function fitPlaces(notice: MapNotice, all: boolean) {
    moveMap(
      placesBounds(selectedPlaces(notice, all, filters).map((index) => notice.places[index])),
    );
  }

  function applyBounds() {
    if (!pendingBounds) return;
    setSearchBounds(pendingBounds);
    setPendingBounds(null);
  }

  function onBoundsChange(bounds: Bounds) {
    setMapBounds(bounds);
    if (followNext) {
      setFollowNext(false);
      setSearchBounds(bounds);
      setPendingBounds(null);
      return;
    }
    setPendingBounds(sameBounds(bounds, searchBounds) ? null : bounds);
  }

  function moveTo(position: { lat: number; lng: number }) {
    moveMap({ south: position.lat, west: position.lng, north: position.lat, east: position.lng });
  }

  return {
    filters,
    setFilters,
    selected,
    select,
    shownPlaces,
    showsAll,
    setShowsAll,
    hovered,
    setHovered,
    sort,
    setSort,
    /** 목록에 보일 공고(필터 + 목록 범위) */
    results,
    /** 필터에만 맞는 공고. 지도의 핀은 범위와 상관없이 이것을 모두 그린다. */
    matching,
    /** 목록이 지도 범위로 좁혀져 있는지 */
    bounded: searchBounds !== null,
    mapReady: mapBounds !== null,
    fit,
    pendingBounds,
    applyBounds,
    onBoundsChange,
    moveTo,
  };
}
