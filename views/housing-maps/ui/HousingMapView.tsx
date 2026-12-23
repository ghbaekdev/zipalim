'use client';

import { ArrowLeft, LocateFixed, RotateCw } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { type MouseEvent, useEffect, useState } from 'react';

import {
  conditionsEntryPath,
  ConditionsOrigin,
} from '@/features/household-profiles/lib/conditionsOrigin';
import ConditionsInvite from '@/features/household-profiles/ui/ConditionsInvite';
import { formatNoticePeriod, placeUnitCount } from '@/features/housing-map/lib/describeMapNotice';
import { initialMapBounds } from '@/features/housing-map/lib/initialMapBounds';
import { mapNoticePath } from '@/features/housing-map/lib/mapNoticePath';
import {
  emptyMapFilters,
  mapSearchParams,
  toMapSearch,
} from '@/features/housing-map/lib/mapSearchParams';
import { selectedPinPlaces } from '@/features/housing-map/lib/selectedPinPlaces';
import { MapSort } from '@/features/housing-map/lib/sortMapResults';
import { MapNoticeStatus } from '@/features/housing-map/model/types';
import type { MapNotice } from '@/features/housing-map/model/types';
import { useHousingMap } from '@/features/housing-map/model/useHousingMap';
import MapFilterBar from '@/features/housing-map/ui/MapFilterBar';
import MapNoticeList from '@/features/housing-map/ui/MapNoticeList';
import MapNoticePanel, { MAP_NOTICE_TITLE_ID } from '@/features/housing-map/ui/MapNoticePanel';
import MapSheet from '@/features/housing-map/ui/MapSheet';
import { noticeCalendarPath } from '@/features/notice-calendar/lib/noticeCalendarPath';
import NoticeCalendarLink from '@/features/notice-calendar/ui/NoticeCalendarLink';
import ShareNoticeButton from '@/features/notice-sharing/ui/ShareNoticeButton';
import SaveNoticeButton from '@/features/saved-housing-notices/ui/SaveNoticeButton';

import { MyhomeKind } from '@/entities/housing-notices/model/types';

import { type MapPoint, MapPointTone } from '@/shared/lib/kakao/mapPoint';
import Button from '@/shared/ui/Button';
import KakaoMap from '@/shared/ui/KakaoMap';
import Select, { SelectItem } from '@/shared/ui/Select';
import { useToast } from '@/shared/ui/ToastProvider';

import { HOUSING_MAP_TITLE } from './HousingMapLoading';

type Props = {
  notices: MapNotice[];
  /** 카카오 지도 JavaScript 키. 없으면 지도 자리에 안내를 그린다. */
  appKey: string | undefined;
  /** 내 조건의 희망 지역. 처음 지도 범위를 정할 때 쓴다. */
  desiredRegions: string[];
  /** 한국 날짜 YYYY-MM-DD */
  today: string;
  signedIn: boolean;
  hasConditions: boolean;
  conditionsFailed: boolean;
  preferNewlywed: boolean;
};

type FocusTarget = { kind: 'panel' } | { kind: 'row'; key: string } | null;

const PIN_SEPARATOR = '#';
const pinId = (key: string, place: number) => `${key}${PIN_SEPARATOR}${place}`;
function parsePinId(id: string) {
  const at = id.lastIndexOf(PIN_SEPARATOR);
  return { key: id.slice(0, at), place: Number(id.slice(at + 1)) };
}
const order = (index: number) => String(index + 1).padStart(2, '0');

function pinText(notice: MapNotice, place: number) {
  const item = notice.places[place];
  if (notice.kind === MyhomeKind.SALE) {
    return { sublabel: '분양', name: `${item.name}, 분양` };
  }
  const count = placeUnitCount(item);
  return count === null
    ? { sublabel: undefined, name: `${item.name}, 임대` }
    : { sublabel: `${count}호`, name: `${item.name}, 임대 ${count}호` };
}

/** 지도는 스크롤하지 않으니 잠시 둘러본 뒤에 조건 입력을 권한다. */
const INVITE_AFTER_MS = 10_000;

export default function HousingMapView({
  notices,
  appKey,
  desiredRegions,
  today,
  signedIn,
  hasConditions,
  conditionsFailed,
  preferNewlywed,
}: Props) {
  const searchParams = useSearchParams();
  // 처음 값은 서버 props가 아니라 지금 주소에서 읽는다. 주소는 history.replaceState로만 바뀌어서,
  // 뒤로 가기로 돌아오면 라우터가 처음 검색 파라미터로 그린 화면을 다시 쓰기 때문이다.
  const [initial] = useState(() => {
    const { filters, selection } = mapSearchParams(searchParams);
    return {
      filters,
      selection,
      fitTo: initialMapBounds(notices, selection, desiredRegions, filters),
    };
  });
  const map = useHousingMap(notices, initial);
  const toast = useToast();
  const router = useRouter();
  const [expanded, setExpanded] = useState(false);
  const [focusTarget, setFocusTarget] = useState<FocusTarget>(null);
  const { selected } = map;
  const calendarHref = selected && noticeCalendarPath(selected.notice, today);

  useEffect(() => {
    if (!focusTarget) return;
    const element =
      focusTarget.kind === 'panel'
        ? document.getElementById(MAP_NOTICE_TITLE_ID)
        : document.querySelector<HTMLElement>(`[data-notice="${CSS.escape(focusTarget.key)}"]`);
    element?.focus();
  }, [focusTarget]);

  const placeCount = map.results.reduce((sum, { places }) => sum + places.length, 0);
  const filtered = JSON.stringify(map.filters) !== JSON.stringify(emptyMapFilters);

  const points: MapPoint[] = selected
    ? [
        ...map.matching
          .filter(({ notice }) => notice.key !== selected.notice.key)
          .flatMap(({ notice, places }) =>
            places.map((index) => ({
              id: pinId(notice.key, index),
              position: notice.places[index].position!,
              label: notice.places[index].name,
              tone: MapPointTone.MUTED,
              approximate: notice.places[index].approximate,
              accessibleName: `${pinText(notice, index).name}. ${notice.title}`,
            })),
          ),
        ...selectedPinPlaces(selected.notice, map.matching).map((index) => {
          const item = selected.notice.places[index];
          const text = pinText(selected.notice, index);
          return {
            id: pinId(selected.notice.key, index),
            position: item.position!,
            // 주소가 하나면 번호는 뜻이 없다.
            label: selected.notice.places.length > 1 ? `${order(index)} ${item.name}` : item.name,
            sublabel: text.sublabel,
            tone: index === selected.place ? MapPointTone.ACTIVE : MapPointTone.DEFAULT,
            approximate: item.approximate,
            accessibleName: `${order(index)} ${text.name}`,
          };
        }),
      ]
    : map.matching.flatMap(({ notice, places }) =>
        places.map((index) => {
          const text = pinText(notice, index);
          return {
            id: pinId(notice.key, index),
            position: notice.places[index].position!,
            label: notice.places[index].name,
            sublabel: text.sublabel,
            tone: notice.key === map.hovered ? MapPointTone.ACTIVE : MapPointTone.DEFAULT,
            approximate: notice.places[index].approximate,
            faded: notice.status === MapNoticeStatus.CLOSED,
            accessibleName:
              notice.status === MapNoticeStatus.CLOSED
                ? `${text.name}, ${MapNoticeStatus.CLOSED}`
                : text.name,
          };
        }),
      );

  function selectFromList(key: string) {
    map.select(key);
    map.setHovered(null);
    setExpanded(true);
    setFocusTarget({ kind: 'panel' });
  }

  /** 사이트 안에서 넘어왔으면 직전 화면으로, 공유 링크로 바로 열었으면 링크대로 주택 공고로 간다. */
  function leaveMap(event: MouseEvent) {
    // Navigation API가 없는 브라우저에서는 링크를 그대로 쓴다. TypeScript DOM 타입에는 아직 없다.
    const { navigation } = window as { navigation?: { canGoBack: boolean } };
    if (!navigation?.canGoBack) return;
    event.preventDefault();
    router.back();
  }

  function backToList() {
    const key = selected?.notice.key;
    map.select(null);
    setFocusTarget(key ? { kind: 'row', key } : null);
  }

  function handlePinSelect(id: string) {
    const { key, place } = parsePinId(id);
    map.select(key, place);
    map.setHovered(null);
    setExpanded(true);
  }

  function handlePinHover(id: string | null) {
    if (selected) return;
    map.setHovered(id === null ? null : parsePinId(id).key);
  }

  function locate() {
    if (!navigator.geolocation) {
      toast({ tone: 'error', message: '이 브라우저에서는 내 위치를 쓸 수 없어요.' });
      return;
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => map.moveTo({ lat: coords.latitude, lng: coords.longitude }),
      () =>
        toast({
          tone: 'error',
          message: '내 위치를 가져오지 못했어요. 브라우저의 위치 권한을 확인해 주세요.',
        }),
      { timeout: 10_000, maximumAge: 60_000 },
    );
  }

  const filterBarProps = {
    notices,
    filters: map.filters,
    onChange: map.setFilters,
    hasConditions,
    conditionsFailed,
  };

  return (
    <main data-map-screen className="hub-page relative flex min-h-[560px] flex-col bg-white!">
      {/* 보이는 제목은 모바일과 데스크톱에 따로 있어 h1은 여기 하나만 둔다. */}
      <h1 className="sr-only">{HOUSING_MAP_TITLE}</h1>
      {!hasConditions && !conditionsFailed && (
        <ConditionsInvite
          continuePath={conditionsEntryPath(
            ConditionsOrigin.MAP,
            toMapSearch(map.filters, { notice: null, place: 0 }),
          )}
          noticeRegions={notices.map((notice) => notice.regions)}
          origin={ConditionsOrigin.MAP}
          revealAfterMs={INVITE_AFTER_MS}
        />
      )}
      <div className="border-hub-line border-b md:hidden">
        <div className="grid h-12 grid-cols-[1fr_auto_1fr] items-center px-2">
          <Link
            href="/housing"
            onClick={leaveMap}
            className="text-hub-ink inline-flex min-h-11 items-center gap-1 justify-self-start rounded-xl px-2 text-sm font-bold"
          >
            <ArrowLeft aria-hidden="true" className="size-4" />
            뒤로
          </Link>
          <p aria-hidden="true" className="text-base font-bold">
            {HOUSING_MAP_TITLE}
          </p>
        </div>
        <MapFilterBar {...filterBarProps} scroll className="px-4 pb-2" />
      </div>

      <div className="relative min-h-0 flex-1">
        <MapSheet
          label={selected ? '공고 정보' : '공고 목록'}
          expanded={expanded}
          onExpandedChange={setExpanded}
        >
          {selected ? (
            <MapNoticePanel
              key={selected.notice.key}
              notice={selected.notice}
              place={selected.place}
              onPlaceChange={(place) => map.select(selected.notice.key, place)}
              onBack={backToList}
              saveAction={
                selected.notice.savable && (
                  <SaveNoticeButton
                    slug={selected.notice.key}
                    saved={selected.notice.saved}
                    signedIn={signedIn}
                    loginNext={selected.notice.href}
                    compact
                  />
                )
              }
              shareAction={
                <ShareNoticeButton
                  title={selected.notice.title}
                  period={formatNoticePeriod(selected.notice.opensOn, selected.notice.closesOn)}
                  path={mapNoticePath(selected.notice.key, selected.place)}
                  appKey={appKey}
                  compact
                />
              }
              calendarLink={calendarHref && <NoticeCalendarLink href={calendarHref} />}
              preferNewlywed={preferNewlywed}
              today={today}
            />
          ) : (
            <>
              <div className="hidden px-5 pt-5 pb-3 md:block">
                <p aria-hidden="true" className="mb-3 text-xl font-bold tracking-[-0.03em]">
                  {HOUSING_MAP_TITLE}
                </p>
                <MapFilterBar {...filterBarProps} />
              </div>
              <div className="text-hub-muted md:border-hub-line flex shrink-0 items-center justify-between gap-3 py-1 pr-3 pl-5 text-sm md:border-t">
                <p aria-live="polite">
                  {map.bounded ? '이 지도 안의 공고' : '조건에 맞는 공고'}{' '}
                  <b className="text-hub-ink tabular-nums">{map.results.length}건</b>
                  <span className="tabular-nums"> · 주소 {placeCount}곳</span>
                </p>
                <Select
                  aria-label="공고 정렬"
                  appearance="custom"
                  className="text-hub-muted hover:bg-hub-filter-surface min-h-11 shrink-0 rounded-xl px-2 text-sm font-semibold [&_svg]:size-3"
                  value={map.sort}
                  onValueChange={(value) => map.setSort(value as MapSort)}
                >
                  <SelectItem value={MapSort.DEADLINE}>마감 임박순</SelectItem>
                  <SelectItem value={MapSort.LATEST}>최신순</SelectItem>
                </Select>
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
                {map.results.length ? (
                  <MapNoticeList
                    entries={map.results}
                    today={today}
                    hovered={map.hovered}
                    onHover={map.setHovered}
                    onSelect={selectFromList}
                  />
                ) : (
                  <div
                    role="status"
                    className="grid justify-items-center gap-3 px-5 py-10 text-center text-sm"
                  >
                    <p className="font-semibold">
                      {!notices.length
                        ? '지금 지도에 표시할 공고가 없어요.'
                        : map.bounded && map.matching.length
                          ? '이 지도 안에는 조건에 맞는 공고가 없어요.'
                          : '조건에 맞는 공고가 없어요.'}
                    </p>
                    <p className="text-hub-muted">
                      {!notices.length
                        ? '위치를 확인한 공고부터 지도에 나와요. 전체 공고는 목록에서 볼 수 있어요.'
                        : map.bounded && map.matching.length
                          ? '지도를 옮기거나 축소한 뒤 다시 찾아 보세요.'
                          : '필터를 바꿔 보세요.'}
                    </p>
                    {!notices.length ? (
                      <Button
                        asChild
                        variant="secondary"
                        className="inline-flex min-h-11 items-center rounded-xl px-4 font-semibold"
                      >
                        <Link href="/housing">공고 목록 보기</Link>
                      </Button>
                    ) : (
                      filtered && (
                        <Button
                          type="button"
                          variant="secondary"
                          className="min-h-11 cursor-pointer rounded-xl px-4 font-semibold"
                          onClick={() => map.setFilters(emptyMapFilters)}
                        >
                          필터 초기화
                        </Button>
                      )
                    )}
                  </div>
                )}
              </div>
            </>
          )}
        </MapSheet>

        <section aria-label="공고 지도" className="absolute inset-0 md:left-[400px]">
          {!selected && map.pendingBounds && (
            <button
              type="button"
              onClick={map.applyBounds}
              className="text-hub-accent hover:bg-hub-card-hover focus-visible:outline-ring absolute top-3 left-1/2 z-10 inline-flex min-h-11 -translate-x-1/2 cursor-pointer items-center gap-1.5 rounded-full bg-white px-4.5 text-sm font-bold whitespace-nowrap shadow-[0_2px_8px_rgb(25_31_40/0.12)] focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              <RotateCw aria-hidden="true" className="size-4" />이 지역에서 다시 찾기
            </button>
          )}
          <KakaoMap
            appKey={appKey}
            points={points}
            fitTo={map.fit.bounds}
            fitRequest={map.fit.request}
            cluster={!selected}
            onSelect={handlePinSelect}
            onBoundsChange={map.onBoundsChange}
            onHover={handlePinHover}
            className="absolute inset-0"
          />
          {map.mapReady && (
            <button
              type="button"
              onClick={locate}
              aria-label="내 위치로 지도 옮기기"
              title="내 위치"
              className="text-hub-ink hover:bg-hub-card-hover focus-visible:outline-ring absolute right-3 z-10 grid size-11 cursor-pointer place-items-center rounded-[0.875rem] bg-white shadow-[0_2px_8px_rgb(25_31_40/0.14)] focus-visible:outline-2 focus-visible:outline-offset-2 max-md:top-[7.5rem] md:bottom-4"
            >
              <LocateFixed aria-hidden="true" className="size-5" />
            </button>
          )}
        </section>
      </div>
    </main>
  );
}
