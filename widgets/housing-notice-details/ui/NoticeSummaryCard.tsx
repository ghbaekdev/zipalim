import { Sparkles } from 'lucide-react';

type Props = { summary: string[] };

/** 공고문을 정리한 요약. 본문의 첫 카드다. */
export default function NoticeSummaryCard({ summary }: Props) {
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
      <ul className="marker:text-hub-blue-ink mt-4 list-disc space-y-2.5 pl-5 text-[1.0625rem] leading-relaxed">
        {summary.map((item, index) => (
          <li key={index}>{item}</li>
        ))}
      </ul>
      <p className="text-hub-subtle mt-4 text-[0.8125rem] leading-relaxed">
        AI가 공고문을 읽고 정리했어요. 최종 조건은 공고문에서 확인해 주세요.
      </p>
    </section>
  );
}
