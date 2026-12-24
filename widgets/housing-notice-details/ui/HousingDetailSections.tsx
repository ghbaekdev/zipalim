import { Fragment } from 'react';
import type { ReactNode } from 'react';

import { HOME_FINDER_SECTION } from '@/features/home-finder/model/homeFinder';
import { RENT_CONVERSION_SECTION } from '@/features/rent-conversions/model/rentConversion';

import type { HousingDocument } from '@/entities/housing-notices/lib/housingDocuments';
import { HousingSectionId } from '@/entities/housing-notices/model/housingDetail';
import type { HousingDetail } from '@/entities/housing-notices/model/housingDetail';

import { AdPlacement } from '@/shared/lib/adPlacements';
import AdSlot from '@/shared/ui/AdSlot';
import DetailCard from '@/shared/ui/DetailCard';

import type { DetailExtra } from '../lib/detailExtras';
import { placeExtras } from '../lib/detailExtras';
import { middleAdIndex } from '../lib/middleAdIndex';
import HousingSourceLink from './HousingSourceLink';
import SectionBlocks from './SectionBlocks';

type Props = {
  detail: HousingDetail;
  documents: HousingDocument[];
  /** 핵심 요약과 본문 사이에 넣을 내용 */
  children?: ReactNode;
  /** "단지 개요" 섹션의 본문 아래에 넣을 내용. 예: 주택 위치 미리보기 */
  overviewExtra?: ReactNode;
  /** 주택 섹션 뒤에 넣을 집 찾기 카드. 주택 섹션이 없으면 섹션들 앞에 넣는다. */
  homeFinder?: ReactNode;
  /** 비용 섹션 뒤에 넣을 보증금·월세 전환 계산기. 비용 섹션이 없으면 섹션들 앞에 넣는다. */
  rentConversion?: ReactNode;
};

export default function HousingDetailSections({
  detail,
  documents,
  children,
  overviewExtra,
  homeFinder,
  rentConversion,
}: Props) {
  const extras = { homeFinder: Boolean(homeFinder), rentConversion: Boolean(rentConversion) };
  const adIndex = middleAdIndex(detail.sections, extras);
  const { lead, after } = placeExtras(detail.sections, extras);
  const cards: Record<DetailExtra['id'], ReactNode> = {
    [HOME_FINDER_SECTION.id]: homeFinder,
    [RENT_CONVERSION_SECTION.id]: rentConversion,
  };
  const contents = [
    ...lead,
    ...detail.sections.flatMap(({ id, title }) => {
      const extra = after[id];
      return [{ id: `detail-${id}`, title }, ...(extra ? [extra] : [])];
    }),
  ];
  return (
    <>
      <DetailCard id="detail-summary" title="핵심 요약">
        <ul className="mt-3 list-disc space-y-1.5 pl-5 leading-relaxed">
          {detail.summary.map((item, index) => (
            <li key={index}>{item}</li>
          ))}
        </ul>
        <p className="text-hub-muted mt-3 text-sm">
          공고문을 바탕으로 AI가 정리했어요. 최종 조건은 공식 공고문에서 확인해 주세요.
        </p>
      </DetailCard>
      {children}
      {/* 넓은 화면에서는 왼쪽 목차(PageToc)가 대신한다. */}
      <nav aria-label="공고 상세 목차" className="hub-card p-5 sm:px-8 lg:hidden">
        <ol className="flex flex-wrap gap-2 text-sm">
          {contents.map(({ id, title }) => (
            <li key={id}>
              <a
                href={`#${id}`}
                className="bg-hub-filter-surface text-hub-muted hover:bg-hub-filter-hover inline-flex min-h-11 items-center rounded-[0.625rem] px-3 font-semibold"
              >
                {title}
              </a>
            </li>
          ))}
        </ol>
      </nav>
      {lead.map(({ id }) => (
        <Fragment key={id}>{cards[id]}</Fragment>
      ))}
      {detail.sections.map(({ id, title, source, blocks }, index) => (
        <Fragment key={id}>
          <DetailCard
            id={`detail-${id}`}
            title={title}
            number={index + 1}
            aside={<HousingSourceLink source={source} documents={documents} />}
          >
            <div className="mt-2">
              <SectionBlocks section={{ title, source }} blocks={blocks} documents={documents} />
            </div>
            {id === HousingSectionId.OVERVIEW && overviewExtra && (
              <div className="mt-4">{overviewExtra}</div>
            )}
          </DetailCard>
          {after[id] && cards[after[id].id]}
          {index === adIndex && (
            <AdSlot placement={AdPlacement.DETAIL_MIDDLE} className="min-[90rem]:hidden" />
          )}
        </Fragment>
      ))}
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
  );
}
