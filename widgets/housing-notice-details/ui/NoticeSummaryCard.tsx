import { Sparkles } from 'lucide-react';

import type { HousingDocument } from '@/entities/housing-notices/lib/housingDocuments';
import { housingSourceLink } from '@/entities/housing-notices/lib/housingSourceLink';
import type { HousingBrief } from '@/entities/housing-notices/model/housingDetail';

import FoldedSection from './FoldedSection';
import HousingSourceLink from './HousingSourceLink';

type Props = {
  summary: string[];
  /** 원문 쪽이 붙은 요약. 이 규격이 생기기 전에 정리한 공고면 null이고 summary를 보여준다. */
  brief: HousingBrief | null;
  documents: HousingDocument[];
};

/** 공고문을 정리한 요약. 본문의 첫 카드다. */
export default function NoticeSummaryCard({ summary, brief, documents }: Props) {
  return (
    <section
      id="detail-summary"
      aria-labelledby="detail-summary-heading"
      className="hub-card hub-card-body scroll-mt-4"
    >
      <h2
        id="detail-summary-heading"
        className="flex items-center gap-2 text-lg font-extrabold tracking-tight"
      >
        <Sparkles aria-hidden="true" className="text-hub-blue-ink size-5.5" />
        AI 요약
      </h2>
      {brief ? (
        <BriefBody brief={brief} documents={documents} />
      ) : (
        <ul className="marker:text-hub-blue-ink mt-4 list-disc space-y-2.5 pl-5 text-[1.0625rem] leading-relaxed">
          {summary.map((item, index) => (
            <li key={index}>{item}</li>
          ))}
        </ul>
      )}
      <p className="text-hub-subtle mt-4 text-[0.8125rem] leading-relaxed">
        {brief && hasPageLink(brief, documents)
          ? 'AI가 공고문을 읽고 정리했어요. 쪽 번호를 누르면 원문이 열려요.'
          : 'AI가 공고문을 읽고 정리했어요. 최종 조건은 공고문에서 확인해 주세요.'}
      </p>
    </section>
  );
}

/** 요약에 쪽 번호 링크가 하나라도 보이는지 */
function hasPageLink({ points, questions }: HousingBrief, documents: HousingDocument[]) {
  return [...points, ...questions].some(
    ({ source }) => source.page && housingSourceLink(source, documents),
  );
}

type BriefBodyProps = { brief: HousingBrief; documents: HousingDocument[] };

function BriefBody({ brief: { lead, points, questions }, documents }: BriefBodyProps) {
  return (
    <>
      <p className="mt-4 text-[1.0625rem] leading-relaxed">{lead}</p>
      <ul className="mt-4 space-y-3.5">
        {points.map(({ label, text, source }, index) => (
          <li key={index}>
            <p className="text-hub-blue-ink text-sm font-bold">{label}</p>
            <p className="mt-0.5 leading-relaxed">
              {text} <HousingSourceLink inline source={source} documents={documents} />
            </p>
          </li>
        ))}
      </ul>
      {questions.length > 0 && (
        <div className="mt-5">
          <h3 className="mb-1 text-[0.9375rem] font-bold">이런 점이 궁금하다면</h3>
          {questions.map(({ question, answer, source }, index) => (
            <FoldedSection key={index} title={question} heading="h4">
              {/* 쪽 링크의 누르는 자리가 위의 접는 줄에 닿지 않게 띄운다. */}
              <p className="text-hub-muted pt-3 text-[0.9375rem] leading-relaxed">
                {answer} <HousingSourceLink inline source={source} documents={documents} />
              </p>
            </FoldedSection>
          ))}
        </div>
      )}
    </>
  );
}
