import { ArrowLeft } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';

import SaleNoticeView from '@/views/sale-notices/ui/SaleNoticeView';

import LocationPreview from '@/widgets/housing-map-panels/ui/LocationPreview';
import { formatSalePeriod } from '@/widgets/sale-notice-details/ui/SaleDetailSections';

import { saleNoticeMapPreview } from '@/features/housing-map/lib/noticeMapPreview';
import NoticeMapLink from '@/features/housing-map/ui/NoticeMapLink';
import { noticeCalendarPath } from '@/features/notice-calendar/lib/noticeCalendarPath';
import NoticeCalendarLink from '@/features/notice-calendar/ui/NoticeCalendarLink';
import ShareNoticeButton from '@/features/notice-sharing/ui/ShareNoticeButton';
import { saleSearchParams } from '@/features/sale-filters/lib/saleSearchParams';
import SaveNoticeButton from '@/features/saved-housing-notices/ui/SaveNoticeButton';

import { getCurrentAccount } from '@/entities/accounts/api/getCurrentAccount';
import { getGeocodedAddresses } from '@/entities/geocoded-addresses/api/getGeocodedAddresses';
import { getViewerHouseholdProfile } from '@/entities/household-profiles/api/getViewerHouseholdProfile';
import { getHousingBriefs } from '@/entities/housing-notices/api/getHousingBriefs';
import { getMyhomeCatalog } from '@/entities/housing-notices/api/getMyhomeCatalog';
import { getSaleSnapshot } from '@/entities/sale-notices/api/getSaleSnapshot';
import { saleIndexing } from '@/entities/sale-notices/lib/saleIndexing';
import { organizedSaleHrefs } from '@/entities/sale-notices/lib/saleNoticeHref';
import { saleNoticeJsonLd } from '@/entities/sale-notices/lib/saleNoticeJsonLd';
import { saleRegionMarks } from '@/entities/sale-notices/lib/saleRegionMarks';
import { saleSaveKey, savedSaleKeys } from '@/entities/sale-notices/lib/saleSaveKey';
import { saleSaveLinks } from '@/entities/sale-notices/lib/saleSaveLinks';
import { saleStatus } from '@/entities/sale-notices/lib/saleStatus';
import { SaleRegionMark } from '@/entities/sale-notices/model/types';
import type { SaleNotice } from '@/entities/sale-notices/model/types';
import { getSavedHousingNotices } from '@/entities/saved-housing-notices/api/getSavedHousingNotices';

import { koreanToday } from '@/shared/lib/koreanToday';
import Badge from '@/shared/ui/Badge';
import JsonLd from '@/shared/ui/JsonLd';
import Skeleton from '@/shared/ui/Skeleton';

import { requestTime } from '../../../_lib/requestTime';
import {
  canonicalHousingNoticePath,
  pageMetadata,
  saleNoticePath,
  structuredPage,
} from '../../../_lib/seo';

// 검색 로봇이 받는 첫 HTML에 공고 본문이 바로 있도록 로딩 화면 없이 기다린다 (docs/patterns.md)
export const instant = false;

type Props = PageProps<'/housing/sales/[id]'>;

async function findSale(id: string) {
  const snapshot = await getSaleSnapshot();
  const notice = snapshot?.notices.find((item) => item.id === id);
  if (!notice) notFound();
  return notice;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const [notice, now, catalog, briefs] = await Promise.all([
    findSale((await params).id),
    requestTime(),
    getMyhomeCatalog().catch(() => null),
    getHousingBriefs().catch(() => null),
  ]);
  const { organized, thin } = saleIndexing(
    catalog?.notices ?? null,
    briefs,
    koreanToday(now),
  )(notice);
  const path = saleNoticePath(notice.id);
  return {
    ...pageMetadata(
      organized ? canonicalHousingNoticePath(organized) : path,
      notice.title,
      [notice.location, notice.kind, '신혼부부 특별공급 물량과 청약 일정을 확인하세요.'].join(
        ' · ',
      ),
      path,
    ),
    ...(thin && { robots: { index: false } }),
  };
}

export default async function Page({ params, searchParams }: Props) {
  const [notice, now] = await Promise.all([findSale((await params).id), requestTime()]);
  const today = koreanToday(now);
  // 청약홈 공고는 모두 캘린더에 있다.
  const calendarHref = noticeCalendarPath(
    { opensOn: notice.application.startsOn, closesOn: notice.application.endsOn },
    today,
  );
  const share = {
    title: notice.title,
    period: formatSalePeriod(notice.application),
    path: saleNoticePath(notice.id),
    appKey: process.env.KAKAO_JAVASCRIPT_KEY,
  };
  const organizedHref = await organizedDetailHref(notice, searchParams);
  const structured = structuredPage(saleNoticePath(notice.id));
  return (
    <>
      {structured && <JsonLd data={saleNoticeJsonLd(notice, structured)} />}
      <SaleNoticeView
        notice={notice}
        organizedHref={organizedHref}
        status={saleStatus(notice.application, today)}
        backLink={
          <Suspense fallback={<SaleListLink href="/housing/sales" />}>
            <SaleListReturn searchParams={searchParams} />
          </Suspense>
        }
        regionMarks={
          <Suspense>
            <RegionMarks notice={notice} />
          </Suspense>
        }
        saveControl={
          <Suspense fallback={<Skeleton className="h-11 w-36 rounded-xl" />}>
            <SaleSaveControl notice={notice} />
          </Suspense>
        }
        shareControl={<ShareNoticeButton {...share} />}
        barControls={
          <>
            <Suspense fallback={<Skeleton className="size-13 rounded-[0.875rem]" />}>
              <SaleSaveControl notice={notice} compact />
            </Suspense>
            <ShareNoticeButton {...share} compact />
          </>
        }
        mapLink={
          <Suspense>
            <SaleMapButton notice={notice} now={now} />
          </Suspense>
        }
        calendarLink={calendarHref && <NoticeCalendarLink href={calendarHref} />}
        locationPreview={
          <Suspense fallback={<p>{notice.address}</p>}>
            <SaleLocation notice={notice} now={now} />
          </Suspense>
        }
      />
    </>
  );
}

/**
 * 좌표를 찾지 못했거나 주소 사전을 읽지 못하면 주소만 보여준다.
 * 지도 화면이 이 공고를 보여주지 않으면(마감 등) "지도에서 보기"를 뺀다.
 */
async function SaleLocation({ notice, now }: SaleMapProps) {
  const { places, href } = await saleMapState({ notice, now });
  if (!places) return <p>{notice.address}</p>;
  return (
    <LocationPreview places={places} mapHref={href} appKey={process.env.KAKAO_JAVASCRIPT_KEY} />
  );
}

async function SaleMapButton(props: SaleMapProps) {
  const { places, href } = await saleMapState(props);
  return places && href ? <NoticeMapLink href={href} /> : null;
}

type SaleMapProps = { notice: SaleNotice; now: number };

/** 미리보기에 찍을 주소와, 지도 화면이 이 공고를 보여줄 때의 주소. 읽기는 모두 캐시된다. */
async function saleMapState({ notice, now }: SaleMapProps) {
  const [geocoded, catalog, snapshot] = await Promise.all([
    getGeocodedAddresses().catch(() => []),
    getMyhomeCatalog().catch(() => null),
    getSaleSnapshot().catch(() => null),
  ]);
  return saleNoticeMapPreview(notice, {
    catalog: catalog?.notices ?? null,
    snapshot,
    geocoded,
    now,
  });
}

/** 보던 목록의 필터 */
async function readListParams(searchParams: Props['searchParams']) {
  const query = await searchParams;
  return saleSearchParams({
    get: (key) => (typeof query[key] === 'string' ? query[key] : null),
  });
}

/** 같은 공고의 공고문을 정리한 상세 주소. 없거나 읽지 못하면 null. 목록으로 돌아갈 필터를 이어 준다. */
async function organizedDetailHref(notice: SaleNotice, searchParams: Props['searchParams']) {
  if (!notice.catalogSlugs.length) return null;
  const [catalog, briefs, params] = await Promise.all([
    getMyhomeCatalog().catch(() => null),
    getHousingBriefs().catch(() => []),
    readListParams(searchParams),
  ]);
  const href = organizedSaleHrefs(catalog?.notices ?? [], briefs)(notice);
  return href && params.size ? `${href}?${params}` : href;
}

async function SaleListReturn({ searchParams }: Pick<Props, 'searchParams'>) {
  const params = await readListParams(searchParams);
  return <SaleListLink href={params.size ? `/housing/sales?${params}` : '/housing/sales'} />;
}

function SaleListLink({ href }: { href: string }) {
  return (
    <Link
      href={href}
      className="text-hub-muted hover:text-hub-ink inline-flex min-h-11 items-center gap-2 text-[0.9375rem] font-semibold"
    >
      <ArrowLeft size={16} aria-hidden="true" /> 분양 공고 목록
    </Link>
  );
}

/** 지역 표시에만 쓴다. 신청 자격을 판정하지 않는다. */
async function RegionMarks({ notice }: { notice: SaleNotice }) {
  const account = await getCurrentAccount();
  const household = await getViewerHouseholdProfile(account?.id).catch(() => null);
  const marks = saleRegionMarks(household, [notice.region]);
  if (!marks.length) return null;
  return (
    <div className="space-y-2">
      <p className="flex flex-wrap gap-1.5">
        {marks.map((mark) => (
          <Badge key={mark} tone="blue">
            {mark}
          </Badge>
        ))}
      </p>
      {marks.includes(SaleRegionMark.RESIDENCE) && (
        <p className="text-hub-muted text-sm">우선공급 대상인지는 공고문에서 확인해 주세요.</p>
      )}
    </div>
  );
}

/** 청약홈 공고와 묶인 카탈로그 공고 가운데 어느 쪽으로 저장했어도 저장된 것으로 본다. */
async function SaleSaveControl({ notice, compact }: { notice: SaleNotice; compact?: boolean }) {
  const account = await getCurrentAccount();
  const saved = account ? await getSavedHousingNotices(account.id).catch(() => null) : [];
  if (!saved) return compact ? null : <p role="status">관심 공고를 불러오지 못했어요.</p>;
  const [catalog, snapshot] = account
    ? await Promise.all([getMyhomeCatalog().catch(() => null), getSaleSnapshot().catch(() => null)])
    : [null, null];
  const links = saleSaveLinks(snapshot?.notices ?? [], catalog?.notices ?? []);
  const keys = savedSaleKeys(notice.id, links);
  return (
    <SaveNoticeButton
      slug={saleSaveKey(notice.id)}
      saved={saved.some(({ notice_slug }) => keys.includes(notice_slug))}
      signedIn={Boolean(account)}
      compact={compact}
      loginNext={`/housing/sales/${notice.id}`}
    />
  );
}
