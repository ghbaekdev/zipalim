import { Fragment } from 'react';
import type { ReactNode } from 'react';

import type { HousingDocument } from '@/entities/housing-notices/lib/housingDocuments';
import { HousingBlockType, HousingSectionId } from '@/entities/housing-notices/model/housingDetail';

import Badge from '@/shared/ui/Badge';
import DetailCard from '@/shared/ui/DetailCard';

import type { PriceTable } from '../lib/areaPrices';
import type { EligibilityPoint } from '../lib/eligibilityPoints';
import type { RecruitRegion } from '../lib/homeSelectionNote';
import { openRecruitTable, QuestionId } from '../lib/questionGroups';
import type { Pitfall, QuestionGroup, SectionPart } from '../lib/questionGroups';
import { foldsPastSteps } from '../lib/scheduleParts';
import type { TrackPeriod } from '../lib/trackSchedule';
import AreaPriceList from './AreaPriceList';
import FoldedSection from './FoldedSection';
import HousingSourceLink from './HousingSourceLink';
import SectionBlocks from './SectionBlocks';

type Props = {
  /** withFactGroups를 거친 묶음. 탭과 광고 자리도 같은 배열로 정한다. */
  groups: QuestionGroup[];
  documents: HousingDocument[];
  /** 지난 일정을 접을 때 견줄 한국 날짜 YYYY-MM-DD */
  today: string;
  /** "누가 신청할 수 있나요?"의 요건 줄 */
  points: EligibilityPoint[];
  /** "언제 무엇을 하나요?"의 유형별 접수일. 유형마다 다르지 않으면 비어 있다. */
  trackPeriods: TrackPeriod[];
  /** "어떤 집이고, 얼마인가요?"의 금액, 주택 위치, 보증금·월세 전환 계산기 */
  prices: PriceTable;
  /** prices를 대신하는, 소득 구간이나 보증금 비율을 고르는 금액. 고를 것이 없으면 비운다. */
  priceChoices?: ReactNode;
  /** 금액 줄에서 집을 세는 말. '세대'나 '호' */
  homeUnit: string;
  /** 분양에서 언제 얼마를 내는지. 자료가 없으면 비운다. */
  payment?: ReactNode;
  /** 금액을 보여줄 집이 없을 때의 안내. 있으면 null */
  homeNote: string | null;
  /** 집이 나중에 정해지는 공고에서 시도마다 묶은 모집 지역. 다른 공고면 비어 있다. */
  regions: RecruitRegion[];
  /** 집을 직접 구하는 공고의 지원금. 자료가 없으면 비운다. */
  support?: ReactNode;
  locationPreview?: ReactNode;
  rentConversion?: ReactNode;
  middleAd?: ReactNode;
  /** middleAd를 뒤에 붙일 묶음의 순서. 두지 않으면 -1 */
  middleAdIndex: number;
};

/** 공고 내용을 신청하려는 사람이 묻는 순서로 보여주는 카드들 */
export default function QuestionGroups({
  groups,
  documents,
  today,
  points,
  trackPeriods,
  prices,
  priceChoices,
  homeUnit,
  payment,
  homeNote,
  regions,
  support,
  locationPreview,
  rentConversion,
  middleAd,
  middleAdIndex,
}: Props) {
  return openRecruitTable(groups, regions).map(({ id, title, shown, folded, pitfalls }, index) => {
    const shownIds = shown.map(({ section }) => section.id);
    return (
      <Fragment key={id}>
        <DetailCard id={id} title={title}>
          <div className="mt-3 space-y-5 empty:hidden">
            {id === QuestionId.WHO && points.length > 0 && <PointList points={points} />}
            {id === QuestionId.WHEN && trackPeriods.length > 0 && (
              <TrackPeriodList periods={trackPeriods} />
            )}
            {id === QuestionId.HOME && (
              <>
                {homeNote && <p className="leading-relaxed">{homeNote}</p>}
                {regions.length > 0 && <RegionList regions={regions} />}
                {support}
                {priceChoices ?? (prices && <AreaPriceList prices={prices} unit={homeUnit} />)}
                {payment}
                {locationPreview}
                {rentConversion}
              </>
            )}
            {shown.map(({ section, blocks }) => (
              <section
                key={section.id}
                id={`detail-${section.id}`}
                aria-labelledby={`detail-${section.id}-heading`}
                className="scroll-mt-4"
              >
                <div className="-mt-2 mb-1 flex flex-wrap items-center gap-x-3">
                  <h3
                    id={`detail-${section.id}-heading`}
                    className="text-hub-muted text-sm font-semibold"
                  >
                    {section.title}
                  </h3>
                  <HousingSourceLink source={section.source} documents={documents} />
                </div>
                {pitfalls.length > 0 && <PitfallList pitfalls={pitfalls} documents={documents} />}
                <SectionBlocks
                  section={section}
                  blocks={blocks}
                  documents={documents}
                  today={
                    section.id === HousingSectionId.SCHEDULE && foldsPastSteps(blocks, today)
                      ? today
                      : undefined
                  }
                />
              </section>
            ))}
          </div>
          {folded.length > 0 && (
            <div className="mt-4">
              {folded.map((part) => {
                const { section, blocks } = part;
                const isRest = shownIds.includes(section.id);
                return (
                  <FoldedSection
                    key={section.id}
                    id={isRest ? undefined : `detail-${section.id}`}
                    title={isRest ? restTitle(part, pitfalls) : section.title}
                    source={<HousingSourceLink source={section.source} documents={documents} />}
                  >
                    <SectionBlocks section={section} blocks={blocks} documents={documents} />
                  </FoldedSection>
                );
              })}
            </div>
          )}
        </DetailCard>
        {index === middleAdIndex && middleAd}
      </Fragment>
    );
  });
}

/** 앞부분은 이미 보이는 섹션의 나머지를 펼치는 줄 */
function restTitle({ section, blocks }: SectionPart, pitfalls: Pitfall[]) {
  const count = blocks.reduce(
    (sum, block) => sum + (block.type === HousingBlockType.LIST ? block.items.length : 0),
    0,
  );
  return pitfalls.length && count ? `나머지 ${count}가지 모두 보기` : `${section.title} 더 보기`;
}

function PointList({ points }: { points: EligibilityPoint[] }) {
  return (
    <dl className="grid grid-cols-[4.5rem_minmax(0,1fr)] gap-x-3 gap-y-3">
      {points.map(({ label, value }) => (
        <Fragment key={label}>
          <dt className="text-hub-muted">{label}</dt>
          <dd className="font-semibold tabular-nums">{value}</dd>
        </Fragment>
      ))}
    </dl>
  );
}

function TrackPeriodList({ periods }: { periods: TrackPeriod[] }) {
  return (
    <section aria-labelledby="track-periods-heading">
      <h3 id="track-periods-heading" className="text-hub-muted text-sm font-semibold">
        유형별 접수일
      </h3>
      <dl className="mt-2 space-y-3">
        {periods.map(({ period, names, closed }, index) => (
          <div key={index}>
            <dt className="flex flex-wrap items-center gap-x-2 gap-y-1 font-semibold tabular-nums">
              {period}
              {closed && <Badge className="bg-hub-filter-surface text-hub-muted">접수 종료</Badge>}
            </dt>
            <dd className="text-hub-muted text-[0.9375rem] leading-relaxed">{names.join(', ')}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function RegionList({ regions }: { regions: RecruitRegion[] }) {
  return (
    <div>
      <h3 className="text-hub-muted text-sm font-semibold">모집 지역</h3>
      <ul className="mt-1 space-y-1 leading-relaxed">
        {regions.map(({ sido, sigungus }) => (
          <li key={sido}>{[sido, sigungus.join(', ')].filter(Boolean).join(' ')}</li>
        ))}
      </ul>
    </div>
  );
}

type PitfallListProps = { pitfalls: Pitfall[]; documents: HousingDocument[] };

function PitfallList({ pitfalls, documents }: PitfallListProps) {
  return (
    <ul className="space-y-3 leading-relaxed">
      {pitfalls.map(({ tag, text, source }, index) => (
        <li key={index} className="flex items-start gap-3">
          {tag && (
            <Badge className="bg-hub-urgent-surface text-hub-urgent-ink mt-0.5 shrink-0">
              {tag}
            </Badge>
          )}
          <div className="min-w-0">
            <p>{text}</p>
            {source && <HousingSourceLink source={source} documents={documents} />}
          </div>
        </li>
      ))}
    </ul>
  );
}
