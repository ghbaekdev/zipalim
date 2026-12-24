import type { ReactNode } from 'react';

import { housingDetailToc } from '@/widgets/housing-notice-details/lib/housingDetailToc';
import HousingDetailSections from '@/widgets/housing-notice-details/ui/HousingDetailSections';
import HousingSourceLink from '@/widgets/housing-notice-details/ui/HousingSourceLink';
import HousingNoticeHeader from '@/widgets/housing-notice-headers/ui/HousingNoticeHeader';
import NoticeActionBar from '@/widgets/housing-notice-headers/ui/NoticeActionBar';

import { isHomeFinderTarget } from '@/features/home-finder/lib/isHomeFinderTarget';
import { toRentConversion } from '@/features/rent-conversions/lib/toRentConversion';
import RentConversionCard from '@/features/rent-conversions/ui/RentConversionCard';

import {
  formatHousingPeriod,
  housingFactsLine,
} from '@/entities/housing-notices/lib/formatHousingFacts';
import { formatHousingLocations } from '@/entities/housing-notices/lib/formatHousingLocations';
import { housingDocuments } from '@/entities/housing-notices/lib/housingDocuments';
import { ApplicationStatus } from '@/entities/housing-notices/model/applicationStatus';
import { ApplicationMethod } from '@/entities/housing-notices/model/housingDetail';
import type { HousingDetail } from '@/entities/housing-notices/model/housingDetail';
import { myhomePdfLabels, MyhomePdfStatus } from '@/entities/housing-notices/model/myhomeCatalog';
import type { MyhomeCatalogItem } from '@/entities/housing-notices/model/myhomeCatalog';
import { MyhomeKind } from '@/entities/housing-notices/model/types';

import { AdPlacement } from '@/shared/lib/adPlacements';
import { cn } from '@/shared/lib/cn';
import AdSlot from '@/shared/ui/AdSlot';
import DetailCard from '@/shared/ui/DetailCard';
import PageToc from '@/shared/ui/PageToc';

type Props = {
  notice: MyhomeCatalogItem;
  detail?: HousingDetail;
  /** 상세가 없는 이유 */
  detailMessage: string;
  applicationStatus: ApplicationStatus;
  backLink: ReactNode;
  saveControl: ReactNode;
  shareControl: ReactNode;
  /** 좁은 화면의 하단 막대에 넣을, 아이콘만 있는 저장·공유 버튼 */
  barControls: ReactNode;
  /** 머리의 "지도에서 보기". 지도에 없는 공고면 비운다. */
  mapLink?: ReactNode;
  /** 머리의 "캘린더에서 보기". 캘린더에 없는 공고면 비운다. */
  calendarLink?: ReactNode;
  /** 내 조건 카드. 마감·취소된 공고면 비운다. */
  comparison?: ReactNode;
  /** 상세의 "단지 개요" 아래에 넣을 주택 위치 미리보기 */
  locationPreview?: ReactNode;
  /** 단지가 많은 공고의 집 찾기 카드 */
  homeFinder?: ReactNode;
  benefitControl: ReactNode;
};

export default function HousingNoticeCatalogView({
  notice,
  detail,
  detailMessage,
  applicationStatus,
  backLink,
  saveControl,
  shareControl,
  barControls,
  mapLink,
  calendarLink,
  comparison,
  locationPreview,
  homeFinder,
  benefitControl,
}: Props) {
  const { summary, locations } = formatHousingLocations(
    detail?.facts.regions.map(({ sido, sigungu }) => [sido, sigungu].filter(Boolean).join(' ')) ??
      notice.regions,
  );
  const officialUrl = notice.resolvedOfficialUrl ?? notice.officialUrl;
  const cancelled = notice.pdfStatus === MyhomePdfStatus.CANCELLED;
  const correcting = notice.pdfStatus === MyhomePdfStatus.CORRECTION_PENDING;
  const online =
    !cancelled &&
    applicationStatus !== ApplicationStatus.CLOSED &&
    detail?.facts.application.methods.includes(ApplicationMethod.ONLINE);
  const official = officialUrl
    ? { url: officialUrl, label: online ? '온라인 신청' : '공식 공고 보기' }
    : undefined;
  const documents = housingDocuments(notice);
  const [pdf] = documents;
  const conversion = detail && toRentConversion(detail);
  const conversionSource = detail?.facts.conversion?.source;
  const sources = new Map(
    (notice.aliases ?? []).flatMap(({ slug, officialUrl: url }) =>
      url && url !== officialUrl ? [[url, slug] as const] : [],
    ),
  );

  return (
    <main data-action-bar className="hub-page">
      <div className={cn(detail ? 'hub-detail' : 'hub-reading', 'hub-page-content sm:pt-6')}>
        <div className="px-1 max-lg:mb-1 lg:col-span-2 lg:-mb-2">{backLink}</div>
        {detail && (
          <PageToc
            title="공고 목차"
            items={housingDetailToc(detail, {
              homeFinder: isHomeFinderTarget(detail),
              rentConversion: Boolean(conversion),
              match: Boolean(comparison),
            })}
          />
        )}
        <article className="relative grid min-w-0 gap-3 sm:gap-4">
          <HousingNoticeHeader
            saveControl={saveControl}
            shareControl={shareControl}
            mapLink={mapLink}
            calendarLink={calendarLink}
            title={notice.title}
            metadata={[
              notice.supplier,
              notice.supplyType || (notice.kind === MyhomeKind.RENT ? '공공임대' : '공공분양'),
              summary,
            ]
              .filter(Boolean)
              .join(' · ')}
            announceDate={notice.announceDate}
            status={cancelled || correcting ? myhomePdfLabels[notice.pdfStatus] : applicationStatus}
            period={formatHousingPeriod(notice, detail?.facts)}
            facts={detail && housingFactsLine(detail.facts)}
            official={official}
            pdfUrl={pdf?.url}
            pdfConverted={notice.pdfConverted}
          >
            {locations.length > 1 && (
              <details className="mt-2 text-sm">
                <summary className="text-hub-muted w-fit cursor-pointer py-2">
                  전체 공급 지역 보기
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
          </HousingNoticeHeader>
          {detail ? (
            <HousingDetailSections
              detail={detail}
              documents={documents}
              overviewExtra={locationPreview}
              homeFinder={homeFinder}
              rentConversion={
                conversion && (
                  <RentConversionCard
                    conversion={conversion}
                    source={
                      conversionSource && (
                        <HousingSourceLink source={conversionSource} documents={documents} />
                      )
                    }
                  />
                )
              }
            >
              {comparison}
            </HousingDetailSections>
          ) : (
            <DetailCard id="detail-pending" title="공고 상세">
              <p className="text-hub-muted mt-2">{detailMessage}</p>
            </DetailCard>
          )}
          {!detail && comparison}
          {/* 상세가 없는 공고는 내용이 적어 광고를 두지 않는다. */}
          {detail && <AdSlot placement={AdPlacement.DETAIL_BOTTOM} />}
          {benefitControl}
          {/* 본문을 읽는 동안 따라오게 본문 높이만큼의 칸 안에서 고정한다. */}
          {detail && (
            <div className="absolute inset-y-0 left-full ml-10 hidden min-[90rem]:block">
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
    </main>
  );
}
