import { ChevronDown } from 'lucide-react';
import type { ReactNode } from 'react';

import { areaPrices } from '@/widgets/housing-notice-details/lib/areaPrices';
import { eligibilityPoints } from '@/widgets/housing-notice-details/lib/eligibilityPoints';
import { housingDetailToc } from '@/widgets/housing-notice-details/lib/housingDetailToc';
import { middleAdIndex } from '@/widgets/housing-notice-details/lib/middleAdIndex';
import { noticeFigures } from '@/widgets/housing-notice-details/lib/noticeFigures';
import {
  questionGroups,
  withFactGroups,
} from '@/widgets/housing-notice-details/lib/questionGroups';
import HousingSourceLink from '@/widgets/housing-notice-details/ui/HousingSourceLink';
import NoticeActions from '@/widgets/housing-notice-details/ui/NoticeActions';
import NoticeHero from '@/widgets/housing-notice-details/ui/NoticeHero';
import NoticeStateCard from '@/widgets/housing-notice-details/ui/NoticeStateCard';
import NoticeSummaryCard from '@/widgets/housing-notice-details/ui/NoticeSummaryCard';
import QuestionGroups from '@/widgets/housing-notice-details/ui/QuestionGroups';
import SectionBlocks from '@/widgets/housing-notice-details/ui/SectionBlocks';
import NoticeActionBar from '@/widgets/housing-notice-headers/ui/NoticeActionBar';

import { toRentConversion } from '@/features/rent-conversions/lib/toRentConversion';
import RentConversionCard from '@/features/rent-conversions/ui/RentConversionCard';

import { formatHousingLocations } from '@/entities/housing-notices/lib/formatHousingLocations';
import { housingDocuments } from '@/entities/housing-notices/lib/housingDocuments';
import { mergeTieredUnits } from '@/entities/housing-notices/lib/mergeTieredUnits';
import { NoticeState } from '@/entities/housing-notices/lib/noticeState';
import { ApplicationStatus } from '@/entities/housing-notices/model/applicationStatus';
import { ApplicationMethod } from '@/entities/housing-notices/model/housingDetail';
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
  /** 신청 기간과 배지. 취소·정정 중인 공고면 null */
  period: { text: string; badge: string | null } | null;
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
  /** 좁은 화면의 머리에 두는 내 조건 한 줄 */
  matchLine?: ReactNode;
  /** 내 조건 카드. 마감·취소된 공고면 비운다. */
  comparison?: ReactNode;
  /** "어떤 집이고, 얼마인가요?"에 넣을 주택 위치 미리보기 */
  locationPreview?: ReactNode;
  /** 단지가 많은 공고의 집 찾기 카드 */
  homeFinder?: ReactNode;
  benefitControl: ReactNode;
};

export default function HousingNoticeCatalogView({
  notice,
  detail,
  state,
  applicationStatus,
  period,
  listPath,
  backLink,
  controls,
  barControls,
  mapLink,
  calendarLink,
  matchLine,
  comparison,
  locationPreview,
  homeFinder,
  benefitControl,
}: Props) {
  const { summary: region, locations } = formatHousingLocations(
    detail?.facts.regions.map(({ sido, sigungu }) => [sido, sigungu].filter(Boolean).join(' ')) ??
      notice.regions,
  );
  const officialUrl = notice.resolvedOfficialUrl ?? notice.officialUrl;
  const online =
    applicationStatus !== ApplicationStatus.CLOSED &&
    detail?.facts.application.methods.includes(ApplicationMethod.ONLINE);
  const official = officialUrl
    ? {
        url: officialUrl,
        label: online ? '온라인 신청' : '공식 공고 보기',
        muted: state === NoticeState.CANCELLED,
      }
    : undefined;
  const documents = housingDocuments(notice);
  const [pdf] = documents;
  const content = detail && detailContent(detail, { hasPreview: Boolean(locationPreview) });
  const sources = new Map(
    (notice.aliases ?? []).flatMap(({ slug, officialUrl: url }) =>
      url && url !== officialUrl ? [[url, slug] as const] : [],
    ),
  );

  return (
    <main data-action-bar data-page-tabs={content && ''} className="hub-page">
      <div className="hub-notice hub-page-content sm:pt-6">
        <div className="mb-1 px-1">{backLink}</div>
        <article className="relative grid min-w-0 gap-3 sm:gap-4">
          <div className="hub-notice-head">
            <NoticeHero
              title={notice.title}
              // 정정 내용을 확인하는 중이면 상태 칩이 이미 알린다.
              corrected={notice.title.includes('정정') && state !== NoticeState.CORRECTING}
              status={
                state === NoticeState.CANCELLED || state === NoticeState.CORRECTING
                  ? myhomePdfLabels[notice.pdfStatus]
                  : applicationStatus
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
              figures={content?.figures ?? []}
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
              {sources.size > 0 && (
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
                </ul>
              )}
            </NoticeHero>
            <NoticeActions
              period={period}
              official={official}
              original={pdf && { url: pdf.url, converted: notice.pdfConverted }}
              controls={controls}
              mapLink={mapLink}
              calendarLink={calendarLink}
            />
          </div>
          {content && (
            <PageTabs
              label="공고 목차"
              items={housingDetailToc(content.groups, { homeFinder: Boolean(homeFinder) })}
            />
          )}
          <div className="hub-notice-body">
            <div data-area="summary" className="min-w-0">
              {detail && <NoticeSummaryCard summary={detail.summary} />}
              {!detail && state !== NoticeState.ACTIVE && (
                <NoticeStateCard state={state} officialUrl={officialUrl} listPath={listPath} />
              )}
            </div>
            {homeFinder && (
              <div data-area="finder" className="min-w-0">
                {homeFinder}
              </div>
            )}
            {/* 카드가 화면보다 길면 카드 안에서 넘겨 본다. */}
            <div
              data-area="match"
              className="min-w-0 empty:hidden lg:sticky lg:top-22 lg:max-h-[calc(100dvh-7rem)] lg:self-start lg:overflow-y-auto lg:rounded-3xl"
            >
              {comparison}
            </div>
            <div data-area="rest" className="grid min-w-0 content-start gap-3 sm:gap-4">
              {detail && content && (
                <>
                  <QuestionGroups
                    groups={content.groups}
                    documents={documents}
                    points={content.points}
                    prices={content.prices}
                    locationPreview={locationPreview}
                    rentConversion={
                      content.conversion && (
                        <RentConversionCard
                          conversion={content.conversion}
                          source={
                            detail.facts.conversion?.source && (
                              <HousingSourceLink
                                source={detail.facts.conversion.source}
                                documents={documents}
                              />
                            )
                          }
                        />
                      )
                    }
                    middleAd={
                      <AdSlot
                        placement={AdPlacement.DETAIL_MIDDLE}
                        className="min-[97rem]:hidden"
                      />
                    }
                    middleAdIndex={middleAdIndex(content.groups)}
                  />
                  {detail.unresolved.length > 0 && (
                    <DetailCard id="detail-unresolved" title="공고문에서 확인하지 못한 내용">
                      <ul className="mt-3 list-disc space-y-1.5 pl-5 leading-relaxed">
                        {detail.unresolved.map((item, index) => (
                          <li key={index}>{item}</li>
                        ))}
                      </ul>
                    </DetailCard>
                  )}
                </>
              )}
              {benefitControl}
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
        original={
          pdf
            ? { url: pdf.url, label: notice.pdfConverted ? 'PDF 변환본 보기' : '원문 보기' }
            : official
        }
      />
      <OpenHashTarget />
    </main>
  );
}

/** 상세에서 뽑아 머리, 탭, 본문이 함께 쓰는 값 */
function detailContent(detail: HousingDetail, { hasPreview }: { hasPreview: boolean }) {
  // 규격 2 이전에 정리한 상세에는 locations가 없다.
  const places = mergeTieredUnits(detail.locations ?? []);
  const points = eligibilityPoints(detail.facts);
  const prices = areaPrices(detail, places);
  const conversion = toRentConversion(detail);
  const { groups, contact } = questionGroups(detail.sections);
  return {
    figures: noticeFigures(detail.facts, places),
    points,
    prices,
    conversion,
    contact,
    groups: withFactGroups(groups, {
      who: points.length > 0,
      home: Boolean(prices || hasPreview || conversion),
    }),
  };
}
