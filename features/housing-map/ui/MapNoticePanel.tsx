'use client';

import { ArrowLeft, Sparkles } from 'lucide-react';
import Link from 'next/link';
import { type ReactNode, useState } from 'react';

import { cn } from '@/shared/lib/cn';
import Button from '@/shared/ui/Button';

import { formatNoticePeriod, noticeTiming } from '../lib/describeMapNotice';
import { PlaceSort } from '../lib/selectedPlaces';
import type { MapListNotice, PlaceUnitsState } from '../model/types';
import MapMatchLink from './MapMatchLink';
import PlaceDetails from './PlaceDetails';
import PlaceGroupToggle from './PlaceGroupToggle';
import PlaceList from './PlaceList';

type Props = {
  notice: MapListNotice;
  /** 고른 단지의 순번. 공고만 골랐으면 null */
  place: number | null;
  /** 목록과 핀에 보일 단지의 순번 */
  places: number[];
  /** 주택형별 금액을 받는 상태 */
  units: PlaceUnitsState;
  showsAll: boolean;
  onShowsAllChange: (showsAll: boolean) => void;
  /** null이면 단지 카드에서 공고로 돌아간다. */
  onPlaceChange: (place: number | null) => void;
  onBack: () => void;
  /** 조건이 없을 때 조건 입력으로 가는 주소 */
  conditionsHref: string | null;
  /** 저장 버튼 자리. 저장할 수 없는 공고면 비운다. */
  saveAction?: ReactNode;
  /** 공유 버튼 자리 */
  shareAction: ReactNode;
  /** "캘린더에서 보기" 자리. 날짜를 모르는 공고면 비운다. */
  calendarLink?: ReactNode;
};

export const MAP_NOTICE_TITLE_ID = 'map-notice-title';

/** 지도 화면에서 고른 공고 한 건. 상세와 같은 순서로 보여주고, 단지를 누르면 단지 카드로 바뀐다. */
export default function MapNoticePanel({
  notice,
  place,
  places,
  units,
  showsAll,
  onShowsAllChange,
  onPlaceChange,
  onBack,
  conditionsHref,
  saveAction,
  shareAction,
  calendarLink,
}: Props) {
  const [sort, setSort] = useState<PlaceSort>(PlaceSort.DEPOSIT);
  const types = showsAll ? null : (notice.group?.types ?? null);
  // 단지가 하나면 카드로 나누지 않고 공고 안에 함께 보여준다.
  const only = notice.places.length === 1 ? notice.places[0] : null;
  const card = !only && place !== null ? notice.places[place] : null;

  return (
    <article aria-labelledby={MAP_NOTICE_TITLE_ID} className="flex min-h-0 flex-1 flex-col">
      <div className="flex shrink-0 items-center justify-between px-3 md:pt-3">
        <button
          type="button"
          onClick={card ? () => onPlaceChange(null) : onBack}
          className="text-hub-accent hover:bg-hub-row-hover focus-visible:outline-ring inline-flex min-h-11 cursor-pointer items-center gap-1 rounded-xl px-2 text-sm font-bold focus-visible:outline-2"
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          {card ? '공고 정보로' : '목록으로'}
        </button>
        <div className="flex items-center gap-1">
          {saveAction}
          {shareAction}
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pt-1 pb-5">
        {card ? (
          <div className="grid grid-cols-[minmax(0,1fr)] gap-2">
            <header>
              <p className="text-hub-muted truncate text-[0.8125rem]">{notice.title}</p>
              <h2
                id={MAP_NOTICE_TITLE_ID}
                tabIndex={-1}
                className="mt-0.5 text-[1.1875rem] leading-snug font-extrabold tracking-[-0.02em] focus:outline-none"
              >
                {card.name || card.address}
              </h2>
            </header>
            <PlaceDetails notice={notice} place={card} types={types} units={units} />
          </div>
        ) : (
          <div className="grid grid-cols-[minmax(0,1fr)] gap-4">
            <NoticeHead notice={notice} showsAll={showsAll} />
            <MapMatchLink notice={notice} conditionsHref={conditionsHref} />
            {notice.lead && (
              <p className="flex gap-2 text-[0.9375rem] leading-relaxed">
                <Sparkles aria-hidden="true" className="text-hub-blue-ink mt-0.5 size-5 shrink-0" />
                <span>
                  <span className="sr-only">AI 요약 </span>
                  {notice.lead}
                </span>
              </p>
            )}
            <PlaceGroupToggle notice={notice} showsAll={showsAll} onChange={onShowsAllChange} />
            {only ? (
              <section
                aria-labelledby="map-notice-place"
                className="grid grid-cols-[minmax(0,1fr)] gap-1"
              >
                <h3 id="map-notice-place" className="text-[1.0625rem] font-extrabold">
                  {only.name || '주택 위치'}
                </h3>
                <PlaceDetails notice={notice} place={only} types={types} units={units} />
              </section>
            ) : (
              <PlaceList
                notice={notice}
                places={places}
                types={types}
                units={units}
                sort={sort}
                onSortChange={setSort}
                onSelect={onPlaceChange}
              />
            )}
          </div>
        )}
      </div>

      <div className="border-hub-line flex shrink-0 flex-wrap gap-2 border-t px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] whitespace-nowrap *:grow">
        {!card && calendarLink}
        <Button
          asChild
          variant="primary"
          className="inline-flex min-h-13 flex-1 items-center justify-center rounded-[0.875rem] px-4 font-bold"
        >
          <Link href={notice.href}>공고 상세 보기</Link>
        </Button>
      </div>
    </article>
  );
}

/** 상태, 제목, 신청 기간, 대표 숫자 */
function NoticeHead({ notice, showsAll }: { notice: MapListNotice; showsAll: boolean }) {
  const { group } = notice;
  const timing = noticeTiming(notice);
  const period = notice.period ?? formatNoticePeriod(notice.opensOn, notice.closesOn);
  const figures = group && !showsAll ? group.figures : notice.figures;
  const about = [notice.supplier, notice.typeLabel ?? notice.kind].filter(Boolean).join(' · ');
  return (
    <>
      <header>
        <p className="flex flex-wrap items-center gap-x-2 text-[0.8125rem]">
          <strong className="text-hub-filter-blue font-bold">
            {notice.statusText ?? notice.status}
          </strong>
          <span className="text-hub-muted">{about}</span>
        </p>
        <h2
          id={MAP_NOTICE_TITLE_ID}
          tabIndex={-1}
          className="mt-1 text-[1.3125rem] leading-snug font-extrabold tracking-[-0.03em] focus:outline-none"
        >
          {notice.title}
        </h2>
      </header>
      {(period || timing) && (
        <div className="bg-hub-canvas flex items-center justify-between gap-3 rounded-[0.875rem] px-4 py-3">
          <div>
            <p className="text-hub-muted text-[0.8125rem]">신청 기간</p>
            <p className="mt-0.5 text-[0.9375rem] font-bold break-keep tabular-nums">
              {/* '10:00 ~ 01.13(수)' 뒤의 시각만 아랫줄로 떨어지지 않게 물결표에서 줄을 나눈다. */}
              {(period ?? '공고문에서 확인하세요').split(' ~ ').map((part, index) => (
                <span key={index} className="inline-block whitespace-pre">
                  {index > 0 && '~ '}
                  {part}{' '}
                </span>
              ))}
            </p>
          </div>
          {timing && (
            <strong
              className={cn(
                'shrink-0 text-right text-lg font-extrabold tabular-nums',
                timing.urgent ? 'text-hub-urgent-ink' : 'text-hub-blue-ink',
              )}
            >
              {timing.label && <span className="block text-xs font-semibold">{timing.label}</span>}
              {timing.text}
            </strong>
          )}
        </div>
      )}
      {figures.length > 0 ? (
        <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
          {figures.map(({ label, value }) => (
            <div key={label}>
              <dt className="text-hub-muted text-[0.8125rem]">{label}</dt>
              <dd className="mt-0.5 font-bold tracking-[-0.02em] break-keep tabular-nums">
                {value}
              </dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className="text-[0.9375rem] leading-relaxed font-semibold tabular-nums">
          {notice.summary.filter(Boolean).join(' · ')}
        </p>
      )}
    </>
  );
}
