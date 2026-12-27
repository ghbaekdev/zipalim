import { ChevronDown } from 'lucide-react';
import type { ReactNode } from 'react';

import { areaPrices } from '@/widgets/housing-notice-details/lib/areaPrices';
import {
  basicDepositPercent,
  noticeDepositChoices,
} from '@/widgets/housing-notice-details/lib/depositChoices';
import { eligibilityPoints } from '@/widgets/housing-notice-details/lib/eligibilityPoints';
import {
  homeSelectionNote,
  homeSelectionOf,
  recruitRegions,
} from '@/widgets/housing-notice-details/lib/homeSelectionNote';
import { housingDetailToc } from '@/widgets/housing-notice-details/lib/housingDetailToc';
import { middleAdIndex } from '@/widgets/housing-notice-details/lib/middleAdIndex';
import { homeUnit } from '@/widgets/housing-notice-details/lib/noticeFigures';
import { noticeLinks } from '@/widgets/housing-notice-details/lib/noticeLinks';
import {
  questionGroups,
  withFactGroups,
  withHomeSelection,
} from '@/widgets/housing-notice-details/lib/questionGroups';
import type { TrackPeriod } from '@/widgets/housing-notice-details/lib/trackSchedule';
import DepositChoices from '@/widgets/housing-notice-details/ui/DepositChoices';
import HousingSourceLink from '@/widgets/housing-notice-details/ui/HousingSourceLink';
import NoticeActions from '@/widgets/housing-notice-details/ui/NoticeActions';
import NoticeArticlesCard from '@/widgets/housing-notice-details/ui/NoticeArticlesCard';
import NoticeBodyFold from '@/widgets/housing-notice-details/ui/NoticeBodyFold';
import NoticeHero from '@/widgets/housing-notice-details/ui/NoticeHero';
import NoticeLinkButton from '@/widgets/housing-notice-details/ui/NoticeLinkButton';
import NoticeStateCard from '@/widgets/housing-notice-details/ui/NoticeStateCard';
import NoticeSummaryCard from '@/widgets/housing-notice-details/ui/NoticeSummaryCard';
import PaymentPlanCard from '@/widgets/housing-notice-details/ui/PaymentPlanCard';
import QuestionGroups from '@/widgets/housing-notice-details/ui/QuestionGroups';
import RemainingStepsCard from '@/widgets/housing-notice-details/ui/RemainingStepsCard';
import SectionBlocks from '@/widgets/housing-notice-details/ui/SectionBlocks';
import SupportCard from '@/widgets/housing-notice-details/ui/SupportCard';
import NoticeActionBar from '@/widgets/housing-notice-headers/ui/NoticeActionBar';

import { isHomeFinderTarget } from '@/features/home-finder/lib/isHomeFinderTarget';
import { toRentConversion } from '@/features/rent-conversions/lib/toRentConversion';
import type { RentOpening } from '@/features/rent-conversions/model/rentConversion';
import RentConversionCard from '@/features/rent-conversions/ui/RentConversionCard';

import { formatHousingLocations } from '@/entities/housing-notices/lib/formatHousingLocations';
import { housingDocuments } from '@/entities/housing-notices/lib/housingDocuments';
import { withoutInternalTerms } from '@/entities/housing-notices/lib/internalTerms';
import { mergeTieredUnits } from '@/entities/housing-notices/lib/mergeTieredUnits';
import type { NoticePlace } from '@/entities/housing-notices/lib/mergeTieredUnits';
import { noticeBrief } from '@/entities/housing-notices/lib/noticeBrief';
import type { NoticePeriod } from '@/entities/housing-notices/lib/noticePeriod';
import { isEnded, NoticeState } from '@/entities/housing-notices/lib/noticeState';
import type { StepItem } from '@/entities/housing-notices/lib/scheduleSteps';
import { ApplicationStatus } from '@/entities/housing-notices/model/applicationStatus';
import { ApplicationMethod, HomeSelection } from '@/entities/housing-notices/model/housingDetail';
import type { HousingDetail } from '@/entities/housing-notices/model/housingDetail';
import { myhomePdfLabels } from '@/entities/housing-notices/model/myhomeCatalog';
import type { MyhomeCatalogItem } from '@/entities/housing-notices/model/myhomeCatalog';
import { MyhomeKind } from '@/entities/housing-notices/model/types';

import { AdPlacement } from '@/shared/lib/adPlacements';
import AdSlot from '@/shared/ui/AdSlot';
import DetailCard from '@/shared/ui/DetailCard';
import OpenHashTarget from '@/shared/ui/OpenHashTarget';
import PageTabs from '@/shared/ui/PageTabs';

type Props = {
  notice: MyhomeCatalogItem;
  detail?: HousingDetail;
  state: NoticeState;
  applicationStatus: ApplicationStatus;
  /** 지금 신청을 받는 공급 유형이 있는지. 유형이 없는 공고면 true */
  takesApplicants: boolean;
  /** 신청 기간과 배지. 취소·정정 중인 공고면 null */
  period: NoticePeriod | null;
  /** 유형별 접수일. 유형마다 다르지 않으면 비어 있다. */
  trackPeriods: TrackPeriod[];
  /** 한국 날짜 YYYY-MM-DD */
  today: string;
  /** 이 공고가 속한 목록 */
  listPath: '/housing' | '/housing/sales';
  backLink: ReactNode;
  /** 저장·공유 버튼 */
  controls: ReactNode;
  /** 좁은 화면의 하단 막대에 넣을, 아이콘만 있는 저장·공유 버튼 */
  barControls: ReactNode;
  /** "지도에서 보기". 지도에 없는 공고면 비운다. */
  mapLink?: ReactNode;
  /** "캘린더에서 보기". 캘린더에 없는 공고면 비운다. */
  calendarLink?: ReactNode;
  /** 연결된 공고 목록에 넣는, 같은 공고의 청약홈 화면 링크(`<li>`). 없으면 비운다. */
  applyhomeLinks?: ReactNode;
  /** 좁은 화면의 머리에 두는 내 조건 한 줄 */
  matchLine?: ReactNode;
  /** 머리의 핵심 숫자. 상세가 없으면 비운다. */
  figures?: ReactNode;
  /** 내 조건 카드와 집 찾기. 순서는 조건이 있는지에 따라 다르다. */
  matchAndFinder?: ReactNode;
  /** 집 찾기가 없는 공고에서 소득 구간을 고르는 금액. 구간이 없으면 비운다. */
  tierPrices?: ReactNode;
  /** 전환 계산기를 보는 사람의 유형이나 소득 구간에서 열게 한다. 비우면 첫 주택형에서 연다. */
  withRentOpening?: (card: (opening: RentOpening | null) => ReactNode) => ReactNode;
  /** "어떤 집이고, 얼마인가요?"에 넣을 주택 위치 미리보기 */
  locationPreview?: ReactNode;
  /** 끝난 공고에서 권하는 새 회차와 비슷한 공고 */
  alternatives?: ReactNode;
  /** 끝난 공고에 신청한 사람이 볼 남은 일정 */
  remainingSteps?: StepItem[];
  /** 미혼만 신청하는 공고에서 보는 사람에 따라 달라지는 자리. 다른 공고면 비운다. */
  singlesOnly?: {
    /** 기혼이면 내 조건 카드를 대신하는 카드 */
    card: ReactNode;
    /** 조건이 없으면 요약 앞에 두는 한 줄 */
    note: ReactNode;
    /** 기혼이면 큰 버튼을 다른 공고로 바꾸고, side가 있으면 그 아래에 둔다. */
    replaceAction: (
      action: ReactNode,
      blocked: { className: string; side?: ReactNode },
    ) => ReactNode;
  };
  benefitControl: ReactNode;
};

export default function HousingNoticeCatalogView({
  notice,
  detail,
  state,
  applicationStatus,
  takesApplicants,
  period,
  trackPeriods,
  today,
  listPath,
  backLink,
  controls,
  barControls,
  mapLink,
  calendarLink,
  applyhomeLinks,
  matchLine,
  figures,
  matchAndFinder,
  tierPrices,
  withRentOpening = (card) => card(null),
  locationPreview,
  alternatives,
  remainingSteps = [],
  singlesOnly,
  benefitControl,
}: Props) {
  const { summary: region, locations } = formatHousingLocations(
    detail?.facts.regions.map(({ sido, sigungu }) => [sido, sigungu].filter(Boolean).join(' ')) ??
      notice.regions,
  );
  const officialUrl = notice.resolvedOfficialUrl ?? notice.officialUrl;
  const online =
    applicationStatus !== ApplicationStatus.CLOSED &&
    takesApplicants &&
    detail?.facts.application.methods.includes(ApplicationMethod.ONLINE);
  const documents = housingDocuments(notice);
  const brief = detail ? noticeBrief(detail) : null;
  const original = documents[0] && { url: documents[0].url, converted: notice.pdfConverted };
  const ended = isEnded(state);
  const content =
    detail &&
    detailContent(detail, { hasPreview: Boolean(locationPreview), hasConversion: !ended });
  const conversion = content?.conversion;
  const { official, main, side, bar, originalInBar } = noticeLinks({
    state,
    officialUrl,
    pdf: original ?? null,
    online: Boolean(online),
    listPath,
  });
  const replaceAction = singlesOnly?.replaceAction ?? ((action: ReactNode) => action);
  const officialButton = official && (
    <NoticeLinkButton link={official} variant="secondary" className="text-sm font-semibold" />
  );
  // 막대의 아이콘 버튼에 주는 회색 바탕이 링크에도 걸려 파란 바탕을 다시 정한다.
  const barClass = 'bg-primary!';
  const sources = new Map(
    (notice.aliases ?? []).flatMap(({ slug, officialUrl: url }) =>
      url && url !== officialUrl ? [[url, slug] as const] : [],
    ),
  );

  const foldTitle = ended ? '지난 공고 내용 보기' : singlesOnly && '공고 내용 보기';
  const groups = detail && content && (
    <>
      <QuestionGroups
        groups={content.groups}
        documents={documents}
        today={today}
        points={content.points}
        trackPeriods={trackPeriods}
        prices={content.prices}
        priceChoices={
          content.deposits ? (
            <DepositChoices
              choices={content.deposits.choices}
              basicPercent={content.deposits.basicPercent}
              unit={homeUnit(detail.facts.tenure)}
              source={<HousingSourceLink source={content.deposits.source} documents={documents} />}
            />
          ) : (
            tierPrices
          )
        }
        homeUnit={homeUnit(detail.facts.tenure)}
        payment={
          brief &&
          brief.paymentPlans.length > 0 && (
            <PaymentPlanCard
              plans={brief.paymentPlans}
              points={brief.points}
              documents={documents}
            />
          )
        }
        homeNote={content.homeNote}
        regions={content.regions}
        support={
          content.support.length > 0 && (
            <SupportCard support={content.support} documents={documents} />
          )
        }
        locationPreview={locationPreview}
        rentConversion={
          conversion &&
          withRentOpening((opening) => (
            <RentConversionCard
              conversion={conversion}
              opening={opening}
              source={
                detail.facts.conversion?.source && (
                  <HousingSourceLink
                    source={detail.facts.conversion.source}
                    documents={documents}
                  />
                )
              }
            />
          ))
        }
        middleAd={
          // 접힌 자리에서는 광고가 보이지 않는다.
          !foldTitle && (
            <AdSlot placement={AdPlacement.DETAIL_MIDDLE} className="min-[97rem]:hidden" />
          )
        }
        middleAdIndex={middleAdIndex(content.groups)}
      />
      {content.unresolved.length > 0 && (
        <DetailCard id="detail-unresolved" title="공고문에서 확인하지 못한 내용">
          <ul className="mt-3 list-disc space-y-1.5 pl-5 leading-relaxed">
            {content.unresolved.map((item, index) => (
              <li key={index}>{item}</li>
            ))}
          </ul>
        </DetailCard>
      )}
    </>
  );
  const body =
    groups && foldTitle ? (
      <NoticeBodyFold title={foldTitle} foldsForCouples={!ended}>
        {groups}
      </NoticeBodyFold>
    ) : (
      groups
    );

  return (
    <main data-action-bar data-page-tabs={content && !ended ? '' : undefined} className="hub-page">
      <div className="hub-notice hub-page-content sm:pt-6">
        <div className="mb-1 px-1">{backLink}</div>
        <article className="group/notice relative grid min-w-0 gap-3 sm:gap-4">
          <div className="hub-notice-head">
            <NoticeHero
              title={notice.title}
              // 정정 내용을 확인하는 중이면 상태 칩이 이미 알린다.
              corrected={notice.title.includes('정정') && state !== NoticeState.CORRECTING}
              status={
                state === NoticeState.CANCELLED || state === NoticeState.CORRECTING
                  ? myhomePdfLabels[notice.pdfStatus]
                  : state === NoticeState.LIKELY_CLOSED
                    ? '지난 공고'
                    : (period?.status ?? applicationStatus)
              }
              metadata={[
                notice.supplier,
                notice.supplyType || (notice.kind === MyhomeKind.RENT ? '공공임대' : '공공분양'),
                region,
              ]
                .filter(Boolean)
                .join(' · ')}
              announceDate={notice.announceDate}
              period={period}
              figures={figures}
              matchLine={matchLine}
            >
              {locations.length > 1 && (
                <details className="group mt-2 text-sm">
                  <summary className="text-hub-muted flex min-h-11 w-fit cursor-pointer list-none items-center gap-1 [&::-webkit-details-marker]:hidden">
                    전체 공급 지역 보기
                    <ChevronDown
                      aria-hidden="true"
                      className="size-4 shrink-0 group-open:rotate-180"
                    />
                  </summary>
                  <p className="text-hub-muted mt-1 leading-relaxed">{locations.join(', ')}</p>
                </details>
              )}
              {(sources.size > 0 || applyhomeLinks) && (
                <ul aria-label="연결된 공고" className="mt-2 flex flex-wrap gap-x-4 text-sm">
                  {[...sources].map(([url, slug]) => (
                    <li key={url}>
                      <a
                        href={url}
                        target="_blank"
                        rel="noreferrer"
                        className="hub-source-link inline-flex min-h-11 items-center"
                      >
                        {slug.startsWith('rent-') || slug.startsWith('sale-')
                          ? '마이홈 공고'
                          : '연결된 기관 공고'}
                      </a>
                    </li>
                  ))}
                  {applyhomeLinks}
                </ul>
              )}
            </NoticeHero>
            <NoticeActions
              period={period}
              main={replaceAction(
                main && (
                  <NoticeLinkButton
                    link={main}
                    variant={state === NoticeState.CANCELLED ? 'secondary' : 'primary'}
                    className={side ? 'basis-full' : undefined}
                  />
                ),
                { className: 'basis-full', side: officialButton },
              )}
              side={side && officialButton}
              original={original}
              originalInBar={originalInBar}
              controls={controls}
              mapLink={mapLink}
              calendarLink={calendarLink}
            />
          </div>
          {detail && content && !ended && (
            // 기혼인 사람에게 공고 내용을 접어 보여주면 탭도 뺀다.
            <div className="contents group-has-[[data-couple-blocked]]/notice:hidden">
              <PageTabs
                label="공고 목차"
                items={housingDetailToc(content.groups, { homeFinder: isHomeFinderTarget(detail) })}
              />
            </div>
          )}
          <div className="hub-notice-body">
            {alternatives}
            {remainingSteps.length > 0 && <RemainingStepsCard steps={remainingSteps} />}
            {singlesOnly?.card}
            <div data-area="summary" className="grid min-w-0 gap-3 empty:hidden sm:gap-4">
              {singlesOnly?.note}
              {detail && (
                <NoticeSummaryCard summary={detail.summary} brief={brief} documents={documents} />
              )}
              {!detail && state !== NoticeState.ACTIVE && !isEnded(state) && (
                <NoticeStateCard state={state} officialUrl={officialUrl} listPath={listPath} />
              )}
            </div>
            {matchAndFinder}
            <div data-area="rest" className="grid min-w-0 content-start gap-3 sm:gap-4">
              {body}
              {benefitControl}
              <NoticeArticlesCard notice={notice} />
              {content?.contact && (
                <DetailCard
                  id="detail-contact"
                  title={content.contact.title}
                  aside={
                    <HousingSourceLink source={content.contact.source} documents={documents} />
                  }
                >
                  <div className="mt-2">
                    <SectionBlocks
                      section={content.contact}
                      blocks={content.contact.blocks}
                      documents={documents}
                    />
                  </div>
                </DetailCard>
              )}
            </div>
          </div>
          {/* 상세가 없는 공고는 내용이 적어 광고를 두지 않는다. */}
          {detail && <AdSlot placement={AdPlacement.DETAIL_BOTTOM} />}
          {/* 본문을 읽는 동안 따라오게 본문 높이만큼의 칸 안에서 고정한다. 70rem 본문 옆에 160px이 들어가는 폭부터 보인다. */}
          {detail && (
            <div className="absolute inset-y-0 left-full ml-10 hidden min-[97rem]:block">
              <AdSlot
                placement={AdPlacement.DETAIL_RAIL}
                className="[@media(min-height:42rem)]:sticky [@media(min-height:42rem)]:top-6"
              />
            </div>
          )}
        </article>
      </div>
      <NoticeActionBar
        controls={barControls}
        action={replaceAction(bar && <NoticeLinkButton link={bar} className={barClass} />, {
          className: barClass,
        })}
      />
      <OpenHashTarget />
    </main>
  );
}

/** 상세에서 뽑아 탭과 본문이 함께 쓰는 값 */
function detailContent(
  detail: HousingDetail,
  { hasPreview, hasConversion }: { hasPreview: boolean; hasConversion: boolean },
) {
  const points = eligibilityPoints(detail.facts);
  // 규격 2 이전에 정리한 상세에는 locations가 없다.
  const places = mergeTieredUnits(detail.locations ?? []);
  const deposits = depositsOf(detail, places);
  const prices = deposits ? null : areaPrices(detail, places);
  const selection = homeSelectionOf(detail);
  const homeNote = homeSelectionNote(detail, { showsDeposits: Boolean(deposits) });
  const support = selection === HomeSelection.FIND_OWN ? (noticeBrief(detail)?.support ?? []) : [];
  // 비율이 정해진 공고에서 계산기를 두면 아무 금액으로나 바꿀 수 있다고 오해한다.
  const conversion = hasConversion && !homeNote && !deposits ? toRentConversion(detail) : null;
  const { groups, contact } = questionGroups(detail.sections);
  return {
    points,
    prices,
    deposits,
    homeNote: homeNote?.text ?? null,
    regions: selection === HomeSelection.ASSIGNED_LATER ? recruitRegions(detail.facts.regions) : [],
    support,
    conversion,
    contact,
    // 검사가 생기기 전에 게시한 상세에는 규격의 이름이 섞인 문장이 있다.
    unresolved: withoutInternalTerms(detail.unresolved),
    groups: withHomeSelection(
      withFactGroups(groups, {
        who: points.length > 0,
        home: Boolean(prices || deposits || homeNote || hasPreview || conversion),
      }),
      selection,
      homeNote?.title ?? null,
    ),
  };
}

/** 고를 보증금 비율과 처음 보여줄 비율. 고를 것이 없으면 null */
function depositsOf(detail: HousingDetail, places: NoticePlace[]) {
  const choices = noticeDepositChoices(detail);
  const options = noticeBrief(detail)?.depositOptions ?? [];
  if (!choices.length) return null;
  return {
    choices,
    basicPercent: basicDepositPercent(options, places),
    source: options[0].source,
  };
}
