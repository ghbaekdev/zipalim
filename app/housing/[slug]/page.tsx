import { ArrowLeft, ChevronDown } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { cache, Suspense } from 'react';

import HousingNoticeCatalogView from '@/views/housing-notices/ui/HousingNoticeCatalogView';

import HousingBenefitResults from '@/widgets/benefit-results/ui/HousingBenefitResults';
import LocationPreview from '@/widgets/housing-map-panels/ui/LocationPreview';
import { assessmentSources } from '@/widgets/housing-notice-details/lib/assessmentSources';
import { noticeFigures as toNoticeFigures } from '@/widgets/housing-notice-details/lib/noticeFigures';
import FigureList from '@/widgets/housing-notice-details/ui/FigureList';
import HousingAssessmentPanel from '@/widgets/housing-notice-details/ui/HousingAssessmentPanel';
import MatchAndFinder from '@/widgets/housing-notice-details/ui/MatchAndFinder';
import MatchHeadline from '@/widgets/housing-notice-details/ui/MatchHeadline';

import { isHomeFinderTarget } from '@/features/home-finder/lib/isHomeFinderTarget';
import { preferredRegions } from '@/features/home-finder/lib/preferredRegions';
import { finderPlan, groupFigures, mySupplyGroup } from '@/features/home-finder/lib/supplyGroups';
import { toFinderHomes } from '@/features/home-finder/lib/toFinderHomes';
import { HOME_FINDER_SECTION, priceBasis } from '@/features/home-finder/model/homeFinder';
import type { FinderPlan } from '@/features/home-finder/model/homeFinder';
import ConvertibleHomeFinder from '@/features/home-finder/ui/ConvertibleHomeFinder';
import HomeFinderCard from '@/features/home-finder/ui/HomeFinderCard';
import { keepAskableConditions } from '@/features/household-profiles/lib/keepAskableConditions';
import {
  CONDITIONS_ON,
  housingConditionPath,
  housingSearchParams,
} from '@/features/housing-filters/lib/housingSearchParams';
import {
  hasHousingLocations,
  housingNoticeMapPreview,
} from '@/features/housing-map/lib/noticeMapPreview';
import NoticeMapLink from '@/features/housing-map/ui/NoticeMapLink';
import { housingCalendarPath } from '@/features/notice-calendar/lib/housingCalendarPath';
import NoticeCalendarLink from '@/features/notice-calendar/ui/NoticeCalendarLink';
import ShareNoticeButton from '@/features/notice-sharing/ui/ShareNoticeButton';
import { toBenefitViewer } from '@/features/personalized-benefits/lib/toBenefitViewer';
import { toRentConversion } from '@/features/rent-conversions/lib/toRentConversion';
import { RentConversionKind } from '@/features/rent-conversions/model/rentConversion';
import { saleSearchParams } from '@/features/sale-filters/lib/saleSearchParams';
import SaveNoticeButton from '@/features/saved-housing-notices/ui/SaveNoticeButton';

import { isWithdrawalPending } from '@/entities/account-withdrawals/api/isWithdrawalPending';
import { getCurrentAccount } from '@/entities/accounts/api/getCurrentAccount';
import { getBenefits } from '@/entities/benefits/api/getBenefits';
import { benefitDate } from '@/entities/benefits/lib/evaluateBenefit';
import {
  findBenefitCandidates,
  housingBenefitContext,
} from '@/entities/benefits/lib/personalizedBenefits';
import { getGeocodedAddresses } from '@/entities/geocoded-addresses/api/getGeocodedAddresses';
import { getHouseholdProfile } from '@/entities/household-profiles/api/getHouseholdProfile';
import { getViewerHouseholdProfile } from '@/entities/household-profiles/api/getViewerHouseholdProfile';
import type { HouseholdProfile } from '@/entities/household-profiles/model/types';
import { getHousingDetail } from '@/entities/housing-notices/api/getHousingDetail';
import { getHousingDetails } from '@/entities/housing-notices/api/getHousingDetails';
import { getMyhomeCatalog } from '@/entities/housing-notices/api/getMyhomeCatalog';
import { getMyhomeNotice } from '@/entities/housing-notices/api/getMyhomeNotice';
import { assessHousingNotice } from '@/entities/housing-notices/lib/assessHousingNotice';
import { formatHousingPeriod } from '@/entities/housing-notices/lib/formatHousingFacts';
import { housingApplicationStatus } from '@/entities/housing-notices/lib/housingApplicationPeriod';
import { housingDocuments } from '@/entities/housing-notices/lib/housingDocuments';
import { housingNoticeJsonLd } from '@/entities/housing-notices/lib/housingNoticeJsonLd';
import { isHousingDetailTarget } from '@/entities/housing-notices/lib/isHousingDetailTarget';
import { mergeTieredUnits } from '@/entities/housing-notices/lib/mergeTieredUnits';
import { noticePeriod } from '@/entities/housing-notices/lib/noticePeriod';
import { NoticeState, noticeState } from '@/entities/housing-notices/lib/noticeState';
import { ApplicationStatus } from '@/entities/housing-notices/model/applicationStatus';
import type { HousingDetail, HousingFacts } from '@/entities/housing-notices/model/housingDetail';
import { AssessmentKey } from '@/entities/housing-notices/model/housingNotice';
import type { MyhomeCatalogItem } from '@/entities/housing-notices/model/myhomeCatalog';
import { MyhomeKind } from '@/entities/housing-notices/model/types';
import { getSaleSnapshot } from '@/entities/sale-notices/api/getSaleSnapshot';
import { catalogSaveKeys } from '@/entities/sale-notices/lib/saleSaveKey';
import { saleSaveLinks } from '@/entities/sale-notices/lib/saleSaveLinks';
import { getSavedHousingNotices } from '@/entities/saved-housing-notices/api/getSavedHousingNotices';

import { loginPath } from '@/shared/lib/auth/loginPath';
import { koreanToday } from '@/shared/lib/koreanToday';
import DetailCard from '@/shared/ui/DetailCard';
import JsonLd from '@/shared/ui/JsonLd';
import LoadingSkeleton from '@/shared/ui/LoadingSkeleton';
import Skeleton from '@/shared/ui/Skeleton';

import { requestTime } from '../../_lib/requestTime';
import {
  canonicalHousingNoticePath,
  housingNoticePath,
  pageMetadata,
  structuredPage,
} from '../../_lib/seo';

// 검색 로봇이 받는 첫 HTML에 공고 본문이 바로 있도록 로딩 화면 없이 기다린다 (docs/patterns.md)
export const instant = false;

export async function generateMetadata({
  params,
}: PageProps<'/housing/[slug]'>): Promise<Metadata> {
  const { slug } = await params;
  const result = await getMyhomeNotice(slug);
  if (!result) notFound();

  const { notice } = result;
  const description = [
    notice.regions.join(', '),
    notice.supplier,
    notice.supplyType,
    notice.noticeStatus,
    '공고 내용과 공식 원문을 확인하세요.',
  ]
    .filter(Boolean)
    .join(' · ');

  return pageMetadata(canonicalHousingNoticePath(notice), notice.title, description);
}

export default async function Page({ params, searchParams }: PageProps<'/housing/[slug]'>) {
  const { slug } = await params;
  const result = await getMyhomeNotice(slug);
  if (!result) notFound();

  const { notice, verified, relatedSlugs } = result;
  const [now, row] = await Promise.all([requestTime(), getHousingDetail(notice).catch(() => null)]);
  const detail = row?.result;
  const applicationStatus = housingApplicationStatus(notice, detail?.facts, now);
  const upcoming = applicationStatus === ApplicationStatus.UPCOMING;
  const state = noticeState({ notice, detail, loadFailed: row === null, now });
  const cancelled = state === NoticeState.CANCELLED;
  // 끝났거나 취소된 공고는 비교하지 않는다. 상세를 읽지 못했으면 정리 전이라고 말하지 않게 뺀다.
  const comparable =
    state === NoticeState.ACTIVE ||
    state === NoticeState.PREPARING ||
    (state === NoticeState.CORRECTING && isHousingDetailTarget(notice, null, now));
  // 취소·정정 중인 공고의 기간은 옛 값일 수 있어 보여주지 않는다.
  const period =
    cancelled || state === NoticeState.CORRECTING ? null : noticePeriod(notice, detail, now);
  const hasFinder = detail !== undefined && isHomeFinderTarget(detail);
  const share = {
    title: notice.title,
    period: formatHousingPeriod(notice, detail?.facts) && period?.text,
    path: canonicalHousingNoticePath(notice),
    appKey: process.env.KAKAO_JAVASCRIPT_KEY,
  };
  const benefitControl = (
    <details id="housing-support" className="group hub-card scroll-mt-4 px-5 py-3 sm:px-8 sm:py-5">
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 [&::-webkit-details-marker]:hidden">
        <h2 className="text-lg font-bold tracking-tight sm:text-xl">
          이 주택과 함께 볼 주거비 지원
        </h2>
        <ChevronDown aria-hidden="true" className="size-5 shrink-0 group-open:rotate-180" />
      </summary>
      <div id="housing-cost-support" className="scroll-mt-4 pt-3 pb-3">
        <Suspense
          fallback={
            <LoadingSkeleton
              variant="preview"
              rows={2}
              label="주거비 지원 후보를 확인하는 중이에요."
            />
          }
        >
          <NoticeBenefits
            notice={notice}
            facts={detail?.facts}
            verified={verified}
            now={now}
            searchParams={searchParams}
          />
        </Suspense>
      </div>
    </details>
  );
  const structured = structuredPage(canonicalHousingNoticePath(notice));
  return (
    <>
      {structured && <JsonLd data={housingNoticeJsonLd(notice, detail?.facts, structured)} />}
      <HousingNoticeCatalogView
        notice={notice}
        detail={detail}
        state={state}
        applicationStatus={applicationStatus}
        period={period}
        listPath={listPath(notice)}
        backLink={
          <Suspense fallback={<NoticeListLink href={listPath(notice)} />}>
            <NoticeListReturn notice={notice} searchParams={searchParams} />
          </Suspense>
        }
        controls={
          <>
            {!cancelled && (
              <Suspense fallback={<Skeleton className="h-12 rounded-xl" />}>
                <NoticeSaveControl slug={notice.slug} relatedSlugs={relatedSlugs} />
              </Suspense>
            )}
            <ShareNoticeButton {...share} />
          </>
        }
        barControls={
          <>
            {!cancelled && (
              <Suspense fallback={<Skeleton className="size-13 rounded-[0.875rem]" />}>
                <NoticeSaveControl slug={notice.slug} relatedSlugs={relatedSlugs} compact />
              </Suspense>
            )}
            <ShareNoticeButton {...share} compact />
          </>
        }
        mapLink={
          hasHousingLocations(row) && (
            <Suspense>
              <NoticeMapButton notice={notice} row={row} now={now} />
            </Suspense>
          )
        }
        calendarLink={
          <Suspense>
            <NoticeCalendarButton slug={notice.slug} now={now} />
          </Suspense>
        }
        matchLine={
          comparable &&
          detail && (
            <Suspense fallback={<Skeleton className="h-13 rounded-[0.875rem] lg:hidden" />}>
              <NoticeMatchLine notice={notice} detail={detail} upcoming={upcoming} now={now} />
            </Suspense>
          )
        }
        figures={
          detail && (
            <Suspense fallback={<FigureList figures={noticeFigures(detail)} />}>
              <NoticeFigures notice={notice} detail={detail} comparable={comparable} now={now} />
            </Suspense>
          )
        }
        matchAndFinder={
          (comparable || hasFinder) && (
            <Suspense
              fallback={
                <MatchAndFinder
                  // 상세가 없으면 조건이 없는 사람에게는 카드가 없으므로 자리를 잡아 두지 않는다.
                  match={comparable && detail && <AssessmentLoading />}
                  finder={hasFinder && <HomeFinderLoading />}
                  matchFirst={false}
                />
              }
            >
              <NoticeMatchAndFinder
                notice={notice}
                detail={detail}
                comparable={comparable}
                upcoming={upcoming}
                relatedSlugs={relatedSlugs}
                now={now}
                searchParams={searchParams}
              />
            </Suspense>
          )
        }
        locationPreview={
          // 규격 2 이전에 정리한 상세에는 locations가 없다.
          hasHousingLocations(row) && (
            <Suspense>
              <NoticeLocations notice={notice} row={row} now={now} />
            </Suspense>
          )
        }
        benefitControl={benefitControl}
      />
    </>
  );
}

type HousingDetailRow = NonNullable<Awaited<ReturnType<typeof getHousingDetail>>>;

type NoticeLocationsProps = {
  notice: MyhomeCatalogItem;
  /** 지금 원문으로 정리한, 위치가 있는 상세 */
  row: HousingDetailRow;
  now: number;
};

/**
 * 주소 사전을 읽지 못하거나 좌표가 하나도 없으면 그리지 않는다. 상세는 그대로 연다.
 * 지도 화면이 이 공고를 보여주지 않으면(마감, 청약홈 주소에 좌표 없음 등) "지도에서 보기"를 뺀다.
 */
async function NoticeLocations({ notice, row, now }: NoticeLocationsProps) {
  const { places, href } = await noticeMapState({ notice, row, now });
  if (!places) return null;
  return (
    <LocationPreview places={places} mapHref={href} appKey={process.env.KAKAO_JAVASCRIPT_KEY} />
  );
}

async function NoticeMapButton(props: NoticeLocationsProps) {
  const { places, href } = await noticeMapState(props);
  return places && href ? <NoticeMapLink href={href} /> : null;
}

/** 미리보기에 찍을 주소와, 지도 화면이 이 공고를 보여줄 때의 주소. 읽기는 모두 캐시된다. */
async function noticeMapState({ notice, row, now }: NoticeLocationsProps) {
  const [geocoded, catalog, snapshot] = await Promise.all([
    getGeocodedAddresses().catch(() => []),
    getMyhomeCatalog().catch(() => null),
    getSaleSnapshot().catch(() => null),
  ]);
  return housingNoticeMapPreview(notice.slug, row, {
    catalog: catalog?.notices ?? null,
    snapshot,
    geocoded,
    now,
  });
}

function HomeFinderLoading() {
  return (
    <DetailCard {...HOME_FINDER_SECTION}>
      <LoadingSkeleton variant="preview" rows={5} label="이 공고의 집을 불러오는 중이에요." />
    </DetailCard>
  );
}

/** 캘린더와 같은 자료로 판단한다. 하나라도 읽지 못하면 날짜가 어긋날 수 있어 링크를 뺀다. */
async function NoticeCalendarButton({ slug, now }: { slug: string; now: number }) {
  const sources = await Promise.all([
    getMyhomeCatalog(),
    getHousingDetails(),
    getSaleSnapshot(),
  ]).catch(() => null);
  if (!sources) return null;
  const [catalog, facts, snapshot] = sources;
  const href =
    catalog && housingCalendarPath({ catalog: catalog.notices, facts, snapshot, now }, slug);
  return href ? <NoticeCalendarLink href={href} /> : null;
}

/** 잠긴 카드와 높이를 맞춘다. */
function AssessmentLoading() {
  return (
    <section
      id="housing-match"
      aria-labelledby="housing-match-heading"
      className="bg-hub-filter-blue-surface min-h-[30.75rem] scroll-mt-4 rounded-[1.25rem] p-5 sm:min-h-[30.375rem] sm:rounded-3xl sm:p-8 lg:p-5"
    >
      <h2 id="housing-match-heading" className="text-hub-blue-ink text-sm font-bold">
        내 조건과 비교
      </h2>
      <p role="status" className="sr-only">
        내 조건과 비교하는 중이에요.
      </p>
      <Skeleton className="bg-hub-filter-blue-hover mt-4 h-6 w-3/4 max-w-xs" />
      <Skeleton className="bg-hub-filter-blue-hover mt-3 h-4 w-full max-w-sm" />
      <Skeleton className="mt-6 h-48 rounded-2xl bg-white" />
      <Skeleton className="bg-hub-filter-blue-hover mt-4 h-13 max-w-sm rounded-[0.875rem]" />
    </section>
  );
}

type ListReturnProps = Pick<PageProps<'/housing/[slug]'>, 'searchParams'>;

async function readListParams(
  searchParams: ListReturnProps['searchParams'],
  keep = housingSearchParams,
) {
  const params = await searchParams;
  return keep({ get: (key) => (typeof params[key] === 'string' ? params[key] : null) });
}

const isSale = (notice: MyhomeCatalogItem) => notice.kind === MyhomeKind.SALE;
const listPath = (notice: MyhomeCatalogItem) => (isSale(notice) ? '/housing/sales' : '/housing');

async function NoticeListReturn({
  notice,
  searchParams,
}: ListReturnProps & { notice: MyhomeCatalogItem }) {
  const params = await readListParams(
    searchParams,
    isSale(notice) ? saleSearchParams : housingSearchParams,
  );
  const path = listPath(notice);
  return <NoticeListLink href={params.size ? `${path}?${params}` : path} />;
}

function NoticeListLink({ href }: Pick<React.ComponentProps<typeof Link>, 'href'>) {
  return (
    <Link
      href={href}
      className="text-hub-muted hover:text-hub-ink inline-flex min-h-11 items-center gap-2 text-[0.9375rem] font-semibold"
    >
      <ArrowLeft size={16} aria-hidden="true" /> 공고 목록
    </Link>
  );
}

type NoticeBenefitsProps = {
  notice: MyhomeCatalogItem;
  facts?: HousingFacts;
  verified: boolean;
  now: number;
  searchParams: PageProps<'/housing/[slug]'>['searchParams'];
};

async function NoticeBenefits({ notice, facts, verified, now, searchParams }: NoticeBenefitsProps) {
  const [query, benefits] = await Promise.all([searchParams, getBenefits().catch(() => null)]);
  const context = housingBenefitContext(
    { notice, facts, unverified: !verified },
    typeof query.supportRegion === 'string' ? query.supportRegion : '',
    typeof query.supportHome === 'string' ? query.supportHome : '',
    now,
  );
  const account = context.referenceOnly || context.unverified ? null : await getCurrentAccount();
  const pending = account && (await isWithdrawalPending());
  const profile =
    account && !pending ? await getHouseholdProfile(account.id).catch(() => undefined) : null;
  const { slug } = notice;
  return (
    <HousingBenefitResults
      candidates={benefits ? findBenefitCandidates(benefits, context, context.kind) : null}
      context={{ ...context, profile }}
      noticePath={housingNoticePath(slug)}
      slug={slug}
      asOf={benefitDate(now)}
      viewer={toBenefitViewer({
        signedIn: Boolean(account),
        withdrawalPending: Boolean(pending),
        profile,
      })}
    />
  );
}

type NoticeAssessmentProps = Pick<NoticeBenefitsProps, 'notice' | 'now' | 'searchParams'> & {
  detail?: HousingDetail;
  upcoming: boolean;
  relatedSlugs: string[];
};

/** 머리의 한 줄과 내 조건 카드가 함께 쓴다. 조건이 없으면 profile이 null, 읽지 못하면 undefined다. */
const getViewer = cache(async function getViewer() {
  const account = await getCurrentAccount();
  const profile = await getViewerHouseholdProfile(account?.id).catch(() => undefined);
  return { account, profile };
});

type AssessmentInput = Pick<NoticeAssessmentProps, 'notice' | 'detail' | 'now'>;

/** 자격을 따지는 날. 공고일을 모르면 오늘 */
const assessedOn = ({ announceDate }: MyhomeCatalogItem, now: number) =>
  announceDate ?? koreanToday(now);

function assessForViewer({ notice, detail, now }: AssessmentInput, profile: HouseholdProfile) {
  return keepAskableConditions(
    assessHousingNotice(detail?.facts, profile, assessedOn(notice, now), notice.regions),
    profile,
  );
}

/** 조건을 읽지 못하면 아래 카드가 알리므로 뺀다. */
async function NoticeMatchLine({ upcoming, ...input }: AssessmentInput & { upcoming: boolean }) {
  const { profile } = await getViewer();
  if (profile === undefined) return null;
  return (
    <MatchHeadline assessment={profile && assessForViewer(input, profile)} upcoming={upcoming} />
  );
}

type NoticeFiguresProps = {
  notice: MyhomeCatalogItem;
  detail: HousingDetail;
  /** 내 조건과 비교하는 공고인지 */
  comparable: boolean;
  now: number;
};

const placesOf = cache((detail: HousingDetail) => mergeTieredUnits(detail.locations ?? []));
const noticeFigures = (detail: HousingDetail) => toNoticeFigures(detail.facts, placesOf(detail));

/** 머리의 숫자와 집 찾기가 함께 쓴다. 주소 사전을 읽지 못하면 가까운 역만 뺀다. */
const getFinderPlan = cache(async function getFinderPlan(detail: HousingDetail) {
  const geocoded = await getGeocodedAddresses().catch(() => []);
  return finderPlan(
    toFinderHomes(placesOf(detail), geocoded),
    detail.facts.targetGroups,
    priceBasis(detail.facts.tenure),
  );
});

const myGroup = (
  plan: FinderPlan,
  { notice, detail, now }: Pick<NoticeFiguresProps, 'notice' | 'detail' | 'now'>,
  profile: HouseholdProfile | null,
) => mySupplyGroup(plan, profile, assessedOn(notice, now), detail.facts);

/** 내 유형을 정할 수 있으면 그 유형의 숫자. 자리가 밀리지 않게 칸 수가 다르면 공고 전체 숫자를 쓴다. */
async function NoticeFigures({ comparable, ...input }: NoticeFiguresProps) {
  const { detail } = input;
  const figures = noticeFigures(detail);
  if (!comparable || !isHomeFinderTarget(detail)) return <FigureList figures={figures} />;
  const [{ profile }, plan] = await Promise.all([getViewer(), getFinderPlan(detail)]);
  const group = myGroup(plan, input, profile ?? null);
  const mine = group && groupFigures(group, plan.homes, priceBasis(detail.facts.tenure));
  return <FigureList figures={mine?.length === figures.length ? mine : figures} />;
}

type NoticeMatchAndFinderProps = NoticeAssessmentProps & Pick<NoticeFiguresProps, 'comparable'>;

/** 조건이 있거나 읽지 못했으면 내 조건 카드가, 조건이 없으면 집 찾기가 앞에 온다. */
async function NoticeMatchAndFinder({ comparable, ...input }: NoticeMatchAndFinderProps) {
  const { notice, detail, now } = input;
  const profile = comparable ? (await getViewer()).profile : null;
  return (
    <MatchAndFinder
      match={comparable && <NoticeAssessment {...input} />}
      finder={
        detail &&
        isHomeFinderTarget(detail) && (
          <NoticeHomeFinder notice={notice} detail={detail} now={now} profile={profile ?? null} />
        )
      }
      matchFirst={profile !== null}
    />
  );
}

type NoticeHomeFinderProps = Pick<NoticeFiguresProps, 'notice' | 'detail' | 'now'> & {
  profile: HouseholdProfile | null;
};

async function NoticeHomeFinder({ profile, ...input }: NoticeHomeFinderProps) {
  const { detail } = input;
  const plan = await getFinderPlan(detail);
  const conversion = toRentConversion(detail);
  const Finder =
    conversion && conversion.kind !== RentConversionKind.BLOCKED
      ? ConvertibleHomeFinder
      : HomeFinderCard;
  const income =
    profile &&
    assessForViewer(input, profile).items.find(({ key }) => key === AssessmentKey.INCOME);
  const mineId = myGroup(plan, input, profile)?.id ?? null;
  return (
    <Finder
      // 조건을 고치고 돌아오면 처음 고른 유형부터 다시 보여준다.
      key={mineId}
      plan={plan}
      basis={priceBasis(detail.facts.tenure)}
      mineId={mineId}
      preference={{
        regions: profile
          ? preferredRegions((plan.withExcluded ?? plan).homes, profile.desired_regions)
          : [],
        area: income?.onlyArea ?? null,
      }}
    />
  );
}

async function NoticeAssessment({
  notice,
  detail,
  upcoming,
  relatedSlugs,
  now,
  searchParams,
}: NoticeAssessmentProps) {
  const [{ account, profile }, params] = await Promise.all([
    getViewer(),
    readListParams(searchParams),
  ]);
  if (profile === undefined)
    return (
      <p id="housing-match" role="status" className="scroll-mt-4">
        저장한 내 조건을 불러오지 못했어요. 새로고침해 주세요.
      </p>
    );
  const documents = housingDocuments(notice);
  const matchPath = `${housingNoticePath(notice.slug)}${params.size ? `?${params}` : ''}#housing-match`;
  return (
    <HousingAssessmentPanel
      assessment={profile && assessForViewer({ notice, detail, now }, profile)}
      hasDetail={Boolean(detail)}
      upcoming={upcoming}
      supplier={notice.supplier}
      conditionPath={`${housingConditionPath(params)}&notice=${encodeURIComponent(notice.slug)}`}
      loginHref={account ? null : loginPath(matchPath)}
      others={
        isSale(notice)
          ? { href: listPath(notice), label: '다른 분양 공고 보기' }
          : { href: `/housing?conditions=${CONDITIONS_ON}`, label: '조건에 맞는 다른 공고 보기' }
      }
      sources={assessmentSources(detail?.sections ?? [])}
      documents={documents}
      noticeHref={documents[0]?.url ?? notice.resolvedOfficialUrl ?? notice.officialUrl}
      alertControl={
        <Suspense fallback={<Skeleton className="h-13 max-w-sm rounded-[0.875rem] bg-white/35" />}>
          <NoticeSaveControl
            slug={notice.slug}
            relatedSlugs={relatedSlugs}
            loginNext={matchPath}
            label={{ save: '신청일 알림 받기', saved: '관심 공고에 저장했어요' }}
            className="text-hub-blue-ink hover:bg-hub-filter-blue-surface hover:text-hub-blue-ink min-h-13 w-full max-w-sm rounded-[0.875rem] bg-white text-base font-bold focus-visible:outline-white data-saved:bg-transparent data-saved:text-white data-saved:ring-1 data-saved:ring-white data-saved:ring-inset data-saved:hover:bg-white/10"
          />
        </Suspense>
      }
    />
  );
}

type NoticeSaveControlProps = Pick<
  React.ComponentProps<typeof SaveNoticeButton>,
  'slug' | 'compact' | 'loginNext' | 'label' | 'className'
> & { relatedSlugs: string[] };

async function NoticeSaveControl({
  slug,
  relatedSlugs,
  compact,
  ...button
}: NoticeSaveControlProps) {
  const account = await getCurrentAccount();
  const saved = account ? await getSavedHousingNotices(account.id).catch(() => null) : [];
  if (!saved) return compact ? null : <p role="status">관심 공고를 불러오지 못했어요.</p>;
  // 같은 분양을 청약홈 공고로 저장했어도 저장된 것으로 본다. 목록을 못 읽으면 관련 slug만 본다.
  const [snapshot, catalog] = account
    ? await Promise.all([getSaleSnapshot().catch(() => null), getMyhomeCatalog().catch(() => null)])
    : [null, null];
  const keys = catalogSaveKeys(
    relatedSlugs,
    saleSaveLinks(snapshot?.notices ?? [], catalog?.notices ?? []),
  );
  return (
    <SaveNoticeButton
      slug={slug}
      saved={saved.some((notice) => keys.includes(notice.notice_slug))}
      signedIn={Boolean(account)}
      compact={compact}
      {...button}
    />
  );
}
