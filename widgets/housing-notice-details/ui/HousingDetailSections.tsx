import { Fragment } from 'react';
import type { ReactNode } from 'react';

import { HOME_FINDER_SECTION } from '@/features/home-finder/model/homeFinder';
import { RENT_CONVERSION_SECTION } from '@/features/rent-conversions/model/rentConversion';

import type { HousingDocument } from '@/entities/housing-notices/lib/housingDocuments';
import { HousingBlockType, HousingSectionId } from '@/entities/housing-notices/model/housingDetail';
import type {
  HousingBlock,
  HousingDetail,
  HousingSource,
} from '@/entities/housing-notices/model/housingDetail';

import { AdPlacement } from '@/shared/lib/adPlacements';
import AdSlot from '@/shared/ui/AdSlot';
import DetailCard from '@/shared/ui/DetailCard';
import ExpandableTable from '@/shared/ui/ExpandableTable';
import Table, {
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/shared/ui/Table';

import type { DetailExtra } from '../lib/detailExtras';
import { placeExtras } from '../lib/detailExtras';
import { middleAdIndex } from '../lib/middleAdIndex';
import HousingSourceLink from './HousingSourceLink';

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
            <div className="mt-2 space-y-4">
              {blocks.map((block, blockIndex) => (
                <div key={blockIndex}>
                  <DetailBlock block={block} label={title} />
                  {block.source && !sameSource(block.source, source) && (
                    <HousingSourceLink source={block.source} documents={documents} />
                  )}
                </div>
              ))}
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

type DetailBlockProps = { block: HousingBlock; label: string };

function DetailBlock({ block, label }: DetailBlockProps) {
  switch (block.type) {
    case HousingBlockType.TEXT:
      return <p className="leading-relaxed whitespace-pre-line">{block.text}</p>;
    case HousingBlockType.LIST:
      return (
        <ul className="list-disc space-y-1.5 pl-5 leading-relaxed">
          {block.items.map((item, index) => (
            <li key={index}>{item}</li>
          ))}
        </ul>
      );
    case HousingBlockType.STEPS:
      return (
        <ol className="grid gap-5 lg:grid-cols-[repeat(auto-fit,minmax(11rem,1fr))]">
          {block.items.map(({ label: step, when, how }, index) => (
            <li
              key={index}
              className="grid grid-cols-[1.75rem_minmax(0,1fr)] content-start gap-x-3 lg:block"
            >
              <span
                aria-hidden="true"
                className="bg-hub-filter-blue-surface text-hub-blue-ink grid size-7 place-items-center rounded-full text-sm font-bold tabular-nums lg:mb-2"
              >
                {index + 1}
              </span>
              <div>
                <p className="font-semibold">{step}</p>
                <p className="tabular-nums">{when}</p>
                {how && <p className="text-hub-muted text-sm leading-relaxed">{how}</p>}
              </div>
            </li>
          ))}
        </ol>
      );
    case HousingBlockType.TABLE:
      return (
        <ExpandableTable rowCount={block.rows.length}>
          <div
            className="overflow-x-auto"
            role="region"
            aria-label={`${block.caption ?? label} 표`}
            tabIndex={0}
          >
            <Table className="w-full border-collapse text-left text-sm wrap-break-word">
              {block.caption && (
                <TableCaption className="pb-2 text-left font-semibold">
                  {block.caption}
                </TableCaption>
              )}
              <TableHeader className="bg-hub-canvas">
                <TableRow>
                  {block.headers.map((header, index) => (
                    <TableHead
                      key={index}
                      scope="col"
                      className="text-hub-muted px-3 py-2.5 whitespace-nowrap"
                    >
                      {header}
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody className="divide-hub-canvas divide-y">
                {block.rows.map((row, rowIndex) => (
                  <TableRow key={rowIndex}>
                    {row.map((cell, index) => (
                      <TableCell key={index} className="min-w-20 px-3 py-3 align-top tabular-nums">
                        {cell}
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </ExpandableTable>
      );
  }
}

function sameSource(a: HousingSource, b: HousingSource) {
  return a.documentHash === b.documentHash && a.page === b.page && a.sheet === b.sheet;
}
