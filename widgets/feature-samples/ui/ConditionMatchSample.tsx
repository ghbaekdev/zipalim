import { ArrowRight } from 'lucide-react';

import { AssessmentStatus } from '@/entities/housing-notices/model/housingNotice';

import { cn } from '@/shared/lib/cn';
import Badge from '@/shared/ui/Badge';

import SampleFigure from './SampleFigure';

const conditions = [
  ['희망 지역', '서울 동작구'],
  ['혼인 상태', '혼인신고 함'],
  ['자녀', '없음'],
  ['주택 소유', '모두 무주택'],
  ['세대 월평균소득', '520만원'],
] as const;

const results = [
  {
    title: '신혼·신생아 매입임대주택 예비입주자 모집',
    status: AssessmentStatus.ELIGIBLE,
    reason: null,
  },
  {
    title: '행복주택 신혼부부 계층 모집',
    status: AssessmentStatus.UNKNOWN,
    reason: '자산: 총자산을 저장하지 않았어요',
  },
] as const;

type Props = {
  /** 본문 폭이 좁은 화면에서 조건과 결과를 위아래로 둔다. */
  stacked?: boolean;
};

export default function ConditionMatchSample({ stacked }: Props) {
  return (
    <SampleFigure
      caption="내 조건과 비교한 결과의 예시예요. 최종 자격은 공급기관이 판단해요."
      className={cn(
        'bg-hub-filter-blue-surface grid items-center gap-3 sm:rounded-3xl',
        !stacked && 'sm:p-7 md:grid-cols-[minmax(0,4fr)_auto_minmax(0,5fr)] md:gap-4',
      )}
    >
      <div className="rounded-xl bg-white p-5">
        <p className="text-hub-filter-blue text-sm font-bold">내가 등록한 조건</p>
        <dl className="divide-hub-canvas mt-2 divide-y text-[0.9375rem]">
          {conditions.map(([label, value]) => (
            <div key={label} className="flex justify-between gap-4 py-2.5">
              <dt className="text-hub-muted">{label}</dt>
              <dd className="text-right font-semibold tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
      </div>
      <ArrowRight
        aria-hidden="true"
        className={cn(
          'text-primary size-6 rotate-90 justify-self-center',
          !stacked && 'md:rotate-0',
        )}
      />
      <div className="rounded-xl bg-white p-5">
        <p className="text-hub-filter-blue text-sm font-bold">내 조건에 맞는 공고만</p>
        <ul className="divide-hub-canvas mt-2 divide-y">
          {results.map(({ title, status, reason }) => (
            <li key={title} className="py-3.5">
              <p className="leading-snug font-semibold">{title}</p>
              <p className="text-hub-muted mt-2 flex flex-wrap items-baseline gap-2 text-sm">
                <Badge tone={status === AssessmentStatus.ELIGIBLE ? 'blue' : 'neutral'}>
                  {status}
                </Badge>
                {reason}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </SampleFigure>
  );
}
