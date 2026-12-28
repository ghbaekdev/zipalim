import { ArrowLeft, ChevronDown } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { cache, Suspense } from 'react';

import HousingNoticeCatalogView from '@/views/housing-notices/ui/HousingNoticeCatalogView';

import HousingBenefitResults from '@/widgets/benefit-results/ui/HousingBenefitResults';
import LocationPreview from '@/widgets/housing-map-panels/ui/LocationPreview';
import { assessmentSources } from '@/widgets/housing-notice-details/lib/assessmentSources';
import {
  basicDepositPercent,
  noticeDepositChoices,
} from '@/widgets/housing-notice-details/lib/depositChoices';
import {
  homeSelectionOf,
  listsHomes,
} from '@/widgets/housing-notice-details/lib/homeSelectionNote';
import { nextQuickStep } from '@/widgets/housing-notice-details/lib/judgeQuickMatch';
import {
  homeUnit,
  noticeFigures as toNoticeFigures,
} from '@/widgets/housing-notice-details/lib/noticeFigures';
import { takesApplicants } from '@/widgets/housing-notice-details/lib/noticeLinks';
import { tierPriceTables } from '@/widgets/housing-notice-details/lib/tierPriceTables';
import type { TierPriceTable } from '@/widgets/housing-notice-details/lib/tierPriceTables';
import { trackSchedule } from '@/widgets/housing-notice-details/lib/trackSchedule';
import {
  assessedOn,
  assessForViewer,
  hasReliableDates,
  tracksForViewer,
  viewerMatch,
} from '@/widgets/housing-notice-details/lib/viewerMatch';
import CloseNoticeBody from '@/widgets/housing-notice-details/ui/CloseNoticeBody';
import FigureList from '@/widgets/housing-notice-details/ui/FigureList';
import HousingAssessmentPanel from '@/widgets/housing-notice-details/ui/HousingAssessmentPanel';
import HousingSourceLink from '@/widgets/housing-notice-details/ui/HousingSourceLink';
import MatchAndFinder from '@/widgets/housing-notice-details/ui/MatchAndFinder';
import MatchHeadline from '@/widgets/housing-notice-details/ui/MatchHeadline';
import NoticeLinkButton from '@/widgets/housing-notice-details/ui/NoticeLinkButton';
import QuickMatchCard from '@/widgets/housing-notice-details/ui/QuickMatchCard';
import SinglesOnlyCard from '@/widgets/housing-notice-details/ui/SinglesOnlyCard';
import SinglesOnlyNote from '@/widgets/housing-notice-details/ui/SinglesOnlyNote';
import TierPriceList from '@/widgets/housing-notice-details/ui/TierPriceList';

import { isHomeFinderTarget } from '@/features/home-finder/lib/isHomeFinderTarget';
import { preferredRegions } from '@/features/home-finder/lib/preferredRegions';
import {
  finderPlan,
  groupFigures,
  hasYouthIncome,
  mySupplyGroup,
} from '@/features/home-finder/lib/supplyGroups';
import { toFinderHomes } from '@/features/home-finder/lib/toFinderHomes';
import { HOME_FINDER_SECTION, priceBasis } from '@/features/home-finder/model/homeFinder';
import ConvertibleHomeFinder from '@/features/home-finder/ui/ConvertibleHomeFinder';
import HomeFinderCard from '@/features/home-finder/ui/HomeFinderCard';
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
import { rentOpening } from '@/features/rent-conversions/lib/rentOpening';
import { toRentConversion } from '@/features/rent-conversions/lib/toRentConversion';
import { RentConversionKind } from '@/features/rent-conversions/model/rentConversion';
import type { RentOpening } from '@/features/rent-conversions/model/rentConversion';
import { saleSearchParams } from '@/features/sale-filters/lib/saleSearchParams';
import SaveNoticeButton from '@/features/saved-housing-notices/ui/SaveNoticeButton';
import { openAlternatives } from '@/features/similar-notices/lib/openAlternatives';
import NextEditionCard from '@/features/similar-notices/ui/NextEditionCard';
import SimilarNoticeList from '@/features/similar-notices/ui/SimilarNoticeList';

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
import { getHousingBriefs } from '@/entities/housing-notices/api/getHousingBriefs';
import { getHousingDetail } from '@/entities/housing-notices/api/getHousingDetail';
import { getHousingDetails } from '@/entities/housing-notices/api/getHousingDetails';
import { getHousingLocations } from '@/entities/housing-notices/api/getHousingLocations';
import { getMyhomeCatalog } from '@/entities/housing-notices/api/getMyhomeCatalog';
import { getMyhomeNotice } from '@/entities/housing-notices/api/getMyhomeNotice';
import { contractDepositPercent } from '@/entities/housing-notices/lib/contractDeposit';
import { CoupleAccess, coupleAccess } from '@/entities/housing-notices/lib/coupleAccess';
import { formatHousingPeriod } from '@/entities/housing-notices/lib/formatHousingFacts';
import { housingApplicationStatus } from '@/entities/housing-notices/lib/housingApplicationPeriod';
import { housingDocuments } from '@/entities/housing-notices/lib/housingDocuments';
import { housingNoticeJsonLd } from '@/entities/housing-notices/lib/housingNoticeJsonLd';
import { isHousingDetailTarget } from '@/entities/housing-notices/lib/isHousingDetailTarget';
import { isThinNotice } from '@/entities/housing-notices/lib/isThinNotice';
import { mergeTieredUnits, placesInTier } from '@/entities/housing-notices/lib/mergeTieredUnits';
import { switchablePriceTiers } from '@/entities/housing-notices/lib/myPriceTier';
import { noticeBrief } from '@/entities/housing-notices/lib/noticeBrief';
import { noticeModifiedOn } from '@/entities/housing-notices/lib/noticeModifiedOn';
import { endedPeriod, noticePeriod } from '@/entities/housing-notices/lib/noticePeriod';
import {
  noticeSearchDescription,
  noticeSearchTitle,
} from '@/entities/housing-notices/lib/noticeSearchText';
import { isEnded, NoticeState, noticeState } from '@/entities/housing-notices/lib/noticeState';
import { upcomingSteps } from '@/entities/housing-notices/lib/scheduleSteps';
import { viewerPriceTier } from '@/entities/housing-notices/lib/viewerPriceTier';
import { ApplicationStatus } from '@/entities/housing-notices/model/applicationStatus';
import {
  HomeSelection,
  HousingBlockType,
  HousingSectionId,
  HousingTenure,
} from '@/entities/housing-notices/model/housingDetail';
import type { HousingDetail, HousingFacts } from '@/entities/housing-notices/model/housingDetail';
import { AssessmentKey } from '@/entities/housing-notices/model/housingNotice';
import type { MyhomeCatalogItem } from '@/entities/housing-notices/model/myhomeCatalog';
import { MyhomeKind } from '@/entities/housing-notices/model/types';
import { getSaleSnapshot } from '@/entities/sale-notices/api/getSaleSnapshot';
import { saleLinkLabel } from '@/entities/sale-notices/lib/formatSale';
import { salesOpeningNotice } from '@/entities/sale-notices/lib/saleNoticeHref';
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
  saleNoticePath,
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
  const [now, row, catalog, rows] = await Promise.all([
    requestTime(),
    getHousingDetail(notice).catch(() => null),
    getMyhomeCatalog().catch(() => null),
    getHousingDetails().catch(() => null),
  ]);
  const detail = row?.result;
  const thin = isThinNotice({
    notice,
    facts: detail?.facts,
    organizedBefore: rows?.some(({ notice_slug }) => notice_slug === notice.slug) ?? false,
    loadFailed: row === null || rows === null,
    now,
  });
  const title = noticeSearchTitle(notice, catalog?.notices ?? []);
  const description = noticeSearchDescription({
    notice,
    detail,
    state: noticeState({ notice, detail, loadFailed: row === null, now }),
    now,
  });

  return {
    ...pageMetadata(canonicalHousingNoticePath(notice), title, description),
    ...(thin && { robots: { index: false } }),
  };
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
    ((state === NoticeState.CORRECTING || state === NoticeState.CHECK_OFFICIAL) &&
      isHousingDetailTarget(notice, null, now));
  // 취소·정정 중인 공고의 기간은 옛 값일 수 있어 보여주지 않는다.
  const period =
    cancelled || state === NoticeState.CORRECTING
      ? null
      : isEnded(state)
        ? endedPeriod(notice, detail, state)
        : noticePeriod(notice, detail, now, supplyTracksOf(detail));
  const hasFinder = detail !== undefined && !isEnded(state) && isHomeFinderTarget(detail);
  const tierTables = detail && tierPriceTables(detail, priceTiersOf(detail));
  // 집을 직접 구하거나 선정된 뒤에 정해지는 공고에는 지도에서 볼 집이 없다.
  const selection = detail ? homeSelectionOf(detail) : null;
  const hidesMap =
    selection === HomeSelection.FIND_OWN || selection === HomeSelection.ASSIGNED_LATER;
  // 처음 온 사람에게 묻는 첫 질문. 머리, 자리 표시, 내 조건 카드가 함께 쓴다.
  const firstStep = comparable ? nextQuickStep(quickInput({ notice, detail, now }), null) : null;
  const singlesOnly = comparable && detail?.facts.marriage?.unmarriedRequired === true;
  const share = {
    title: notice.title,
    period: period && sharePeriod(notice, detail, now),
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
  const applyhomeSales = await findApplyhomeSales(notice, detail);
  const structured = structuredPage(canonicalHousingNoticePath(notice));
  return (
    <>
      {structured && (
        <JsonLd
          data={housingNoticeJsonLd(notice, detail?.facts, {
            ...structured,
            description: noticeSearchDescription({ notice, detail, state, now }),
            modifiedOn: noticeModifiedOn(notice, row?.organized_at),
          })}
        />
      )}
      <HousingNoticeCatalogView
        notice={notice}
        detail={detail}
        state={state}
        applicationStatus={applicationStatus}
        takesApplicants={
          // 정정 중인 공고의 접수일은 옛 값일 수 있다.
          !hasReliableDates(notice) || takesApplicants(supplyTracksOf(detail), now)
        }
        period={period}
        trackPeriods={period ? trackSchedule(supplyTracksOf(detail), now) : []}
        today={koreanToday(now)}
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
          hasHousingLocations(row) &&
          listsHomes(row.result) &&
          !hidesMap && (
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
        applyhomeLinks={
          applyhomeSales.length > 0 && (
            <Suspense fallback={<ApplyhomeLinks sales={applyhomeSales} />}>
              <ApplyhomeLinksWithList sales={applyhomeSales} searchParams={searchParams} />
            </Suspense>
          )
        }
        matchLine={
          comparable &&
          detail && (
            <Suspense
              fallback={
                // 처음 온 사람이 가장 많아 그 사람이 볼 높이로 자리를 잡아 둔다.
                <Skeleton
                  className={`rounded-[0.875rem] lg:hidden ${firstStep ? 'h-62' : 'h-13'}`}
                />
              }
            >
              <NoticeMatchLine
                notice={notice}
                detail={detail}
                upcoming={upcoming}
                now={now}
                searchParams={searchParams}
                firstStep={firstStep}
              />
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
                checkOfficial={state === NoticeState.CHECK_OFFICIAL}
                upcoming={upcoming}
                relatedSlugs={relatedSlugs}
                now={now}
                searchParams={searchParams}
                firstStep={firstStep}
              />
            </Suspense>
          )
        }
        tierPrices={
          tierTables && (
            <Suspense fallback={<NoticeTierList detail={detail} tables={tierTables} mine={null} />}>
              <NoticeTierPrices
                notice={notice}
                detail={detail}
                comparable={comparable}
                tables={tierTables}
                now={now}
              />
            </Suspense>
          )
        }
        withRentOpening={
          comparable && detail
            ? (card) => (
                <Suspense fallback={card(null)}>
                  <NoticeRentOpening notice={notice} detail={detail} now={now}>
                    {card}
                  </NoticeRentOpening>
                </Suspense>
              )
            : undefined
        }
        locationPreview={
          // 규격 2 이전에 정리한 상세에는 locations가 없다.
          hasHousingLocations(row) &&
          !hidesMap && (
            <Suspense>
              <NoticeLocations notice={notice} row={row} now={now} />
            </Suspense>
          )
        }
        alternatives={
          isEnded(state) && (
            <Suspense fallback={<AlternativesLoading />}>
              <NoticeAlternatives notice={notice} facts={detail?.facts} withNextEdition now={now} />
            </Suspense>
          )
        }
        remainingSteps={state === NoticeState.CLOSED ? remainingSteps(detail, now) : []}
        singlesOnly={
          singlesOnly
            ? {
                card: (
                  <Suspense>
                    <NoticeSinglesOnly notice={notice} facts={detail.facts} now={now} />
                  </Suspense>
                ),
                // 조건이 없는 사람이 가장 많아 먼저 보내고, 필요 없는 사람에게서 뺀다.
                note: (
                  <Suspense fallback={<SinglesOnlyNote />}>
                    <NoticeSinglesNote facts={detail.facts} />
                  </Suspense>
                ),
                replaceAction: (action, blocked) => (
                  <Suspense fallback={<Skeleton className="h-13 flex-1 rounded-[0.875rem]" />}>
                    <NoticeCoupleAction notice={notice} facts={detail.facts} {...blocked}>
                      {action}
                    </NoticeCoupleAction>
                  </Suspense>
                ),
              }
            : undefined
        }
        benefitControl={benefitControl}
      />
    </>
  );
}

/** 이 상세와 같은 공고인 청약홈 공고. 정리된 상세가 아니거나 읽지 못하면 비어 있다. */
async function findApplyhomeSales(notice: MyhomeCatalogItem, detail: HousingDetail | undefined) {
  if (!isSale(notice) || !detail || !noticeBrief(detail)) return [];
  const [snapshot, catalog, briefs] = await Promise.all([
    getSaleSnapshot().catch(() => null),
    getMyhomeCatalog().catch(() => null),
    getHousingBriefs().catch(() => []),
  ]);
  return salesOpeningNotice(
    notice.slug,
    snapshot?.notices ?? [],
    catalog?.notices ?? [],
    briefs,
  ).map((sale) => ({ id: sale.id, title: sale.title, label: saleLinkLabel(sale) }));
}

type ApplyhomeLinksProps = {
  sales: { id: string; title: string; label: string }[];
  /** 보던 목록의 필터 */
  params?: URLSearchParams;
};

function ApplyhomeLinks({ sales, params }: ApplyhomeLinksProps) {
  const query = params?.size ? `?${params}` : '';
  return sales.map(({ id, title, label }) => (
    <li key={id}>
      <Link
        href={`${saleNoticePath(id)}${query}`}
        className="hub-source-link inline-flex min-h-11 items-center"
      >
        {label}
        {/* 한 공고문에 청약홈 공고가 여럿이면 어느 것인지 적는다. */}
        {sales.length > 1 && ` (${title})`}
      </Link>
    </li>
  ));
}

async function ApplyhomeLinksWithList({
  searchParams,
  ...links
}: ApplyhomeLinksProps & ListReturnProps) {
  return (
    <ApplyhomeLinks {...links} params={await readListParams(searchParams, saleSearchParams)} />
  );
}

/** 공유 문구에 넣는 신청 기간. 시작일과 마감일을 모두 모르면 뺀다. */
function sharePeriod(notice: MyhomeCatalogItem, detail: HousingDetail | undefined, now: number) {
  return formatHousingPeriod(notice, detail?.facts) && noticePeriod(notice, detail, now).text;
}

/** 신청이 끝난 뒤의 발표·계약처럼 확실히 읽히는 일정 */
function remainingSteps(detail: HousingDetail | undefined, now: number) {
  const schedule = detail?.sections.find(({ id }) => id === HousingSectionId.SCHEDULE);
  const steps = schedule?.blocks.flatMap((block) =>
    block.type === HousingBlockType.STEPS ? block.items : [],
  );
  return upcomingSteps(steps ?? [], koreanToday(now));
}

function AlternativesLoading() {
  return (
    <div className="hub-card hub-card-body">
      <LoadingSkeleton variant="preview" rows={3} label="비슷한 공고를 찾는 중이에요." />
    </div>
  );
}

type NoticeAlternativesProps = {
  notice: MyhomeCatalogItem;
  facts: HousingFacts | undefined;
  /** 회차만 다른 새 공고를 먼저 보여줄지 */
  withNextEdition?: boolean;
  now: number;
};

/** 신청할 수 없는 공고에서 대신 볼 공고. 목록을 읽지 못하면 목록 링크만 남는다. */
async function NoticeAlternatives({
  withNextEdition = false,
  notice,
  ...input
}: NoticeAlternativesProps) {
  const [{ profile }, sources] = await Promise.all([
    getViewer(),
    Promise.all([getMyhomeCatalog(), getHousingDetails(), getHousingLocations()]).catch(() => null),
  ]);
  const catalog = sources?.[0]?.notices;
  const { next, similar } =
    sources && catalog
      ? openAlternatives({
          ...input,
          notice,
          withNextEdition,
          catalog,
          details: sources[1],
          locations: sources[2],
          profile: profile ?? null,
        })
      : { next: null, similar: [] };
  return (
    <>
      {next && <NextEditionCard {...next} />}
      <SimilarNoticeList notices={similar} listHref={listPath(notice)} />
    </>
  );
}

/** 보는 사람이 미혼만 신청하는 공고를 어떻게 봐야 하는지. 조건을 읽지 못하면 조건이 없는 것과 같다. */
async function viewerAccess(facts: HousingFacts | undefined) {
  const { profile } = await getViewer();
  return coupleAccess(facts, profile ?? null);
}

/** 기혼인 사람에게만 내 조건 카드 대신 보이는 카드. 이미 그려진 공고 내용도 함께 접는다. */
async function NoticeSinglesOnly({ notice, facts, now }: NoticeAlternativesProps) {
  if ((await viewerAccess(facts)) !== CoupleAccess.BLOCKED) return null;
  return (
    <div
      data-area="match"
      data-couple-blocked
      className="grid min-w-0 content-start gap-3 sm:gap-4 lg:self-start"
    >
      <SinglesOnlyCard listHref={otherNotices(notice).href} />
      <NoticeAlternatives notice={notice} facts={facts} now={now} />
      <CloseNoticeBody />
    </div>
  );
}

async function NoticeSinglesNote({ facts }: { facts: HousingFacts }) {
  return (await viewerAccess(facts)) === CoupleAccess.NOTE ? <SinglesOnlyNote /> : null;
}

type NoticeCoupleActionProps = {
  notice: MyhomeCatalogItem;
  facts: HousingFacts;
  className: string;
  /** 바뀐 버튼 아래에 두는 공식 공고 */
  side?: React.ReactNode;
  /** 신청할 수 있는 사람이 볼 버튼 */
  children: React.ReactNode;
};

async function NoticeCoupleAction({
  notice,
  facts,
  className,
  side,
  children,
}: NoticeCoupleActionProps) {
  if ((await viewerAccess(facts)) !== CoupleAccess.BLOCKED) return children;
  const { href } = otherNotices(notice);
  return (
    <>
      <NoticeLinkButton
        link={{ href, label: '다른 공고 보기', external: false }}
        className={className}
      />
      {side}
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

/** 이 공고가 맞지 않는 사람에게 권하는 목록. 임대는 저장한 조건으로 거른다. */
const otherNotices = (notice: MyhomeCatalogItem) =>
  isSale(notice)
    ? { href: listPath(notice), label: '다른 분양 공고 보기' }
    : { href: `/housing?conditions=${CONDITIONS_ON}`, label: '조건에 맞는 다른 공고 보기' };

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
  /** 조건이 없는 사람에게 묻는 첫 질문. 물을 것이 없으면 null */
  firstStep: React.ComponentProps<typeof QuickMatchCard>['first'];
};

/** 머리의 한 줄과 내 조건 카드가 함께 쓴다. 조건이 없으면 profile이 null, 읽지 못하면 undefined다. */
const getViewer = cache(async function getViewer() {
  const account = await getCurrentAccount();
  const profile = await getViewerHouseholdProfile(account?.id).catch(() => undefined);
  return { account, profile };
});

type AssessmentInput = Pick<NoticeAssessmentProps, 'notice' | 'detail' | 'now'>;

const supplyTracksOf = (detail: HousingDetail | undefined) =>
  (detail && noticeBrief(detail)?.supplyTracks) ?? [];

/** 조건과 비교할 때 읽는 상세의 값 */
const matchInput = ({ notice, detail, now }: AssessmentInput) => ({
  notice,
  facts: detail?.facts,
  tracks: supplyTracksOf(detail),
  now,
});

const selfChecksOf = (detail: HousingDetail | undefined) =>
  (detail && noticeBrief(detail)?.selfChecks) ?? [];

/** 조건을 읽지 못하면 아래 카드가 알리므로 뺀다. */
async function NoticeMatchLine({
  upcoming,
  searchParams,
  firstStep,
  ...input
}: AssessmentInput & Pick<NoticeAssessmentProps, 'upcoming' | 'searchParams' | 'firstStep'>) {
  const [{ profile }, params] = await Promise.all([getViewer(), readListParams(searchParams)]);
  if (profile === undefined) return null;
  // 답을 저장해 물을 것이 없어져도 방금 본 결과가 남도록 카드 안에 한 줄을 넣는다.
  return (
    <QuickMatch
      notice={input.notice}
      first={profile ? nextQuickStep(quickInput(input), profile) : firstStep}
      params={params}
      className="border-hub-canvas border-t pt-4 lg:hidden"
    >
      {/* 미혼만 신청하는 공고의 기혼인 사람에게는 바로 아래의 카드가 신청할 수 없다고 알린다. */}
      {coupleAccess(input.detail?.facts, profile) !== CoupleAccess.BLOCKED && (
        <MatchHeadline
          match={profile && viewerMatch({ ...quickInput(input), upcoming }, profile)}
        />
      )}
    </QuickMatch>
  );
}

const quickInput = (input: AssessmentInput) => ({
  ...matchInput(input),
  hasSelfChecks: selfChecksOf(input.detail).length > 0,
});

const noticeConditionPath = (notice: MyhomeCatalogItem, params: URLSearchParams) =>
  `${housingConditionPath(params)}&notice=${encodeURIComponent(notice.slug)}`;

type QuickMatchProps = Pick<
  React.ComponentProps<typeof QuickMatchCard>,
  'first' | 'className' | 'children'
> & { notice: MyhomeCatalogItem; params: URLSearchParams };

function QuickMatch({ notice, params, ...card }: QuickMatchProps) {
  return (
    <QuickMatchCard
      slug={notice.slug}
      supplier={notice.supplier}
      conditionPath={noticeConditionPath(notice, params)}
      others={otherNotices(notice)}
      {...card}
    />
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

/** 보는 사람에 따라 숫자가 바뀌는 공고는 칸 수가 같아야 해 모집을 유형으로 나누지 않는다. */
const noticeFigures = (detail: HousingDetail) =>
  toNoticeFigures(
    detail.facts,
    placesOf(detail),
    undefined,
    isHomeFinderTarget(detail) || priceTiersOf(detail).length ? [] : supplyTracksOf(detail),
    {
      depositOptions: noticeBrief(detail)?.depositOptions,
      homeSelection: homeSelectionOf(detail),
      support: noticeBrief(detail)?.support,
    },
  );

/** 공고에서 고르는 보증금 비율이 있는지. 있으면 소득 구간과 전환 계산기를 보여주지 않는다. */
const hasDepositChoices = cache((detail: HousingDetail) => noticeDepositChoices(detail).length > 0);

/** 같은 집의 금액을 가르는 구간. 금액이 하나이거나 요약과 집이 맞지 않으면 비어 있다. */
const priceTiersOf = cache((detail: HousingDetail) =>
  detail.facts.tenure === HousingTenure.SALE || hasDepositChoices(detail)
    ? []
    : switchablePriceTiers(noticeBrief(detail)?.priceTiers ?? [], placesOf(detail)),
);

/** 보는 사람의 소득으로 정한 구간. 머리의 숫자, 내 조건 카드, 집 목록이 함께 쓴다. */
const viewerTier = (
  { notice, detail, now }: Pick<NoticeFiguresProps, 'notice' | 'detail' | 'now'>,
  profile: HouseholdProfile | null,
) => viewerPriceTier(priceTiersOf(detail), detail.facts, profile, assessedOn(notice, now));

type NoticeTierPricesProps = NoticeFiguresProps & { tables: TierPriceTable[] };

type NoticeTierListProps = Pick<NoticeTierPricesProps, 'detail' | 'tables'> &
  Pick<React.ComponentProps<typeof TierPriceList>, 'mine'>;

function NoticeTierList({ detail, ...prices }: NoticeTierListProps) {
  return (
    <TierPriceList tiers={priceTiersOf(detail)} unit={homeUnit(detail.facts.tenure)} {...prices} />
  );
}

async function NoticeTierPrices({ comparable, tables, ...input }: NoticeTierPricesProps) {
  const { detail } = input;
  const { profile } = await getViewer();
  const mine = comparable ? viewerTier(input, profile ?? null) : null;
  return <NoticeTierList key={mine?.supplyType} detail={detail} tables={tables} mine={mine} />;
}

/** 주소 사전을 읽지 못하면 가까운 역만 뺀다. */
const getFinderAddresses = cache(() => getGeocodedAddresses().catch(() => []));

/** 머리의 숫자와 집 찾기가 함께 쓴다. */
const getFinderPlan = cache(async function getFinderPlan(
  detail: HousingDetail,
  hasIncome: boolean | null,
) {
  return finderPlan(
    toFinderHomes(placesOf(detail), await getFinderAddresses()),
    detail.facts.targetGroups,
    priceBasis(detail.facts),
    hasIncome,
  );
});

/** 보는 사람의 소득에 맞춘 집 목록과 내 유형. 머리의 숫자와 집 찾기가 같은 금액을 쓴다. */
async function viewerPlan(
  { notice, detail, now }: Pick<NoticeFiguresProps, 'notice' | 'detail' | 'now'>,
  profile: HouseholdProfile | null,
) {
  const asOf = assessedOn(notice, now);
  const hasIncome = hasYouthIncome(profile, asOf, detail.facts);
  const plan = await getFinderPlan(detail, hasIncome);
  return { plan, hasIncome, group: mySupplyGroup(plan, profile, asOf, detail.facts) };
}

/** 내 소득 구간이나 유형을 정할 수 있으면 그 숫자. 자리가 밀리지 않게 칸 수가 다르면 공고 전체 숫자를 쓴다. */
async function NoticeFigures({ comparable, ...input }: NoticeFiguresProps) {
  const { detail } = input;
  const figures = noticeFigures(detail);
  const hasFinder = isHomeFinderTarget(detail);
  // 비율을 고르는 공고는 어느 비율의 금액인지 적은 공고 전체의 숫자를 그대로 둔다.
  if (!comparable || hasDepositChoices(detail) || (!hasFinder && !priceTiersOf(detail).length))
    return <FigureList figures={figures} />;
  // 집 목록에 쓸 주소 사전을 조건과 함께 읽기 시작한다.
  const [{ profile }] = await Promise.all([getViewer(), hasFinder && getFinderAddresses()]);
  const tier = viewerTier(input, profile ?? null);
  const mine = tier
    ? toNoticeFigures(detail.facts, placesInTier(detail.locations ?? [], tier.supplyType), null)
    : hasFinder && (await viewerGroupFigures(input, profile ?? null));
  return <FigureList figures={mine && mine.length === figures.length ? mine : figures} />;
}

async function viewerGroupFigures(
  input: Pick<NoticeFiguresProps, 'notice' | 'detail' | 'now'>,
  profile: HouseholdProfile | null,
) {
  const { plan, group } = await viewerPlan(input, profile);
  return group && groupFigures(group, plan.homes, priceBasis(input.detail.facts));
}

type NoticeRentOpeningProps = Pick<NoticeFiguresProps, 'notice' | 'detail' | 'now'> & {
  children: (opening: RentOpening | null) => React.ReactNode;
};

/** 보는 사람의 소득 구간이나 유형의 집에서 여는 전환 계산기. 조건은 보내지 않고 처음 고를 집만 넘긴다. */
async function NoticeRentOpening({ children, ...input }: NoticeRentOpeningProps) {
  const { profile } = await getViewer();
  if (!profile) return children(null);
  const tier = viewerTier(input, profile);
  const supplyTypes = tier ? [tier.supplyType] : await viewerSupplyTypes(input, profile);
  return children(rentOpening(input.detail.locations ?? [], supplyTypes));
}

/** 하나로 정해진 내 유형의 이름. 본인 소득에 따라 금액이 다른데 그 소득을 모르면 비운다. */
async function viewerSupplyTypes(
  input: Pick<NoticeFiguresProps, 'notice' | 'detail' | 'now'>,
  profile: HouseholdProfile,
) {
  const { group, hasIncome } = await viewerPlan(input, profile);
  return !group || (group.incomeCondition && hasIncome === null) ? [] : group.types;
}

type NoticeMatchAndFinderProps = NoticeAssessmentProps &
  Pick<NoticeFiguresProps, 'comparable'> & { checkOfficial: boolean };

/** 조건이 있거나 읽지 못했으면 내 조건 카드가, 조건이 없으면 집 찾기가 앞에 온다. */
async function NoticeMatchAndFinder({
  comparable,
  checkOfficial,
  ...input
}: NoticeMatchAndFinderProps) {
  const { notice, detail, now } = input;
  const profile = comparable ? (await getViewer()).profile : null;
  // 미혼만 신청하는 공고의 기혼인 사람에게는 NoticeSinglesOnly가 이 자리를 대신한다.
  if (coupleAccess(detail?.facts, profile ?? null) === CoupleAccess.BLOCKED) return null;
  return (
    <MatchAndFinder
      match={comparable && <NoticeAssessment {...input} checkOfficial={checkOfficial} />}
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
  const { plan, hasIncome, group } = await viewerPlan(input, profile);
  const conversion = hasDepositChoices(detail) ? null : toRentConversion(detail);
  const Finder =
    conversion && conversion.kind !== RentConversionKind.BLOCKED
      ? ConvertibleHomeFinder
      : HomeFinderCard;
  const income =
    profile &&
    assessForViewer(matchInput(input), profile).items.find(
      ({ key }) => key === AssessmentKey.INCOME,
    );
  const mineId = group?.id ?? null;
  const mineTier = viewerTier(input, profile);
  return (
    <Finder
      // 조건을 고치고 돌아오면 처음 고른 유형과 금액부터 다시 보여준다.
      key={`${mineId}:${hasIncome}:${mineTier?.supplyType}`}
      plan={plan}
      basis={priceBasis(detail.facts)}
      mineId={mineId}
      tiers={priceTiersOf(detail)}
      mineTier={mineTier}
      preference={{
        regions: profile
          ? preferredRegions((plan.withExcluded ?? plan).homes, profile.desired_regions)
          : [],
        area: income?.onlyArea ?? null,
      }}
      contractPercent={contractDepositPercent(noticeBrief(detail))}
      amountNote={hasDepositChoices(detail) ? depositNote(detail) : undefined}
    />
  );
}

/** 집 찾기의 금액이 어느 보증금 비율인지 */
function depositNote(detail: HousingDetail) {
  const percent = basicDepositPercent(noticeBrief(detail)?.depositOptions ?? [], placesOf(detail));
  const basis = percent === null ? '공고의 기본 조건' : `보증금 ${percent}% 기준`;
  return `금액은 ${basis}이에요. 다른 비율의 금액은 아래에서 볼 수 있어요.`;
}

async function NoticeAssessment({
  notice,
  detail,
  upcoming,
  relatedSlugs,
  now,
  searchParams,
  firstStep,
  checkOfficial,
}: NoticeAssessmentProps & { checkOfficial: boolean }) {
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
  const input = matchInput({ notice, detail, now });
  const documents = housingDocuments(notice);
  const sources = assessmentSources(detail?.sections ?? []);
  const marriageSource = sources[AssessmentKey.MARRIAGE];
  const matchPath = `${housingNoticePath(notice.slug)}${params.size ? `?${params}` : ''}#housing-match`;
  return (
    <HousingAssessmentPanel
      assessment={profile && assessForViewer(input, profile)}
      tracks={tracksForViewer(input, profile)}
      hasDetail={Boolean(detail)}
      checkOfficial={checkOfficial}
      upcoming={upcoming}
      supplier={notice.supplier}
      conditionPath={noticeConditionPath(notice, params)}
      quickMatch={
        firstStep && (
          <QuickMatch
            notice={notice}
            first={firstStep}
            params={params}
            className="hub-card hidden p-5 lg:block"
          />
        )
      }
      loginHref={account ? null : loginPath(matchPath)}
      others={otherNotices(notice)}
      sources={sources}
      warning={
        coupleAccess(detail?.facts, profile) === CoupleAccess.ENGAGED && (
          <div className="mt-2 text-[0.9375rem] leading-relaxed">
            <p className="font-semibold">입주 전에 혼인하면 자격이 달라질 수 있어요.</p>
            {marriageSource && <HousingSourceLink source={marriageSource} documents={documents} />}
          </div>
        )
      }
      documents={documents}
      selfChecks={selfChecksOf(detail)}
      priceTierLabel={(detail && viewerTier({ notice, detail, now }, profile)?.label) ?? null}
      noticeHref={documents[0]?.url ?? notice.resolvedOfficialUrl ?? notice.officialUrl}
      alertControl={
        <Suspense fallback={<Skeleton className="h-13 max-w-sm rounded-[0.875rem] bg-white/35" />}>
          <NoticeSaveControl
            slug={notice.slug}
            relatedSlugs={relatedSlugs}
            loginNext={matchPath}
            label={{ save: '신청일 알림 받기', saved: '관심 공고에 저장했어요' }}
            className="text-hub-blue-ink hover:text-hub-blue-ink min-h-13 w-full max-w-sm rounded-[0.875rem] bg-white text-base font-bold hover:bg-white hover:shadow-lg focus-visible:outline-white data-saved:bg-transparent data-saved:text-white data-saved:ring-1 data-saved:ring-white data-saved:ring-inset data-saved:hover:bg-white/10 data-saved:hover:shadow-none motion-safe:transition-shadow"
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
