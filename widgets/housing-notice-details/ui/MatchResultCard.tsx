import { Check, ChevronRight, CircleHelp, X } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';

import { conditionQuestions } from '@/features/household-profiles/lib/conditionDraft';
import { conditionStepOf } from '@/features/household-profiles/lib/conditionStepOf';

import type { HousingDocument } from '@/entities/housing-notices/lib/housingDocuments';
import { housingSourceLink } from '@/entities/housing-notices/lib/housingSourceLink';
import type { HousingBrief, HousingSource } from '@/entities/housing-notices/model/housingDetail';
import { AssessmentStatus } from '@/entities/housing-notices/model/housingNotice';
import type {
  AssessmentItem,
  AssessmentKey,
  HousingAssessment,
} from '@/entities/housing-notices/model/housingNotice';

import { cn } from '@/shared/lib/cn';

import { MatchAction, matchSummary, MatchTone, reasonText, regionText } from '../lib/matchSummary';
import type { MatchSummary } from '../lib/matchSummary';
import { withSubjectParticle } from '../lib/withSubjectParticle';
import ComparisonBar from './ComparisonBar';
import SelfCheckList from './SelfCheckList';

type Props = {
  assessment: HousingAssessment;
  upcoming: boolean;
  supplier: string;
  conditionPath: string;
  /** 로그인했으면 null */
  loginHref: string | null;
  /** 맞지 않을 때 권하는 다른 공고 목록 */
  others: { href: string; label: string };
  sources: Partial<Record<AssessmentKey, HousingSource>>;
  documents: HousingDocument[];
  /** 우리가 묻지 않아 직접 확인할 조건. 맞지 않는 공고에서는 보여주지 않는다. */
  selfChecks: HousingBrief['selfChecks'];
  /** 내 소득으로 정한 금액 구간의 이름. 금액이 소득으로 갈리지 않거나 정하지 못했으면 null */
  priceTierLabel: string | null;
  /** 항목의 원문 위치를 모를 때 여는 공고문. 공고문도 없으면 null */
  noticeHref: string | null;
  alertControl?: ReactNode;
  /** 판정과 따로 알릴 말 */
  warning?: ReactNode;
};

const actionClass =
  'text-hub-blue-ink hover:bg-hub-filter-blue-surface inline-flex min-h-13 w-full max-w-sm items-center justify-center rounded-[0.875rem] bg-white px-4 py-2 text-center font-bold focus-visible:outline-white motion-safe:transition-colors';

const textLinkClass =
  'text-hub-blue-ink inline-flex min-h-11 items-center gap-0.5 text-[0.9375rem] font-bold hover:underline';

const segmentClass = {
  [AssessmentStatus.ELIGIBLE]: 'bg-white',
  [AssessmentStatus.UNKNOWN]: 'bg-white/35',
  [AssessmentStatus.INELIGIBLE]: 'bg-hub-urgent',
};

const statusMarks = {
  [AssessmentStatus.ELIGIBLE]: {
    Icon: Check,
    className: 'bg-hub-filter-blue-surface text-hub-blue-ink',
  },
  [AssessmentStatus.UNKNOWN]: {
    Icon: CircleHelp,
    className: 'bg-hub-filter-surface text-hub-muted',
  },
  [AssessmentStatus.INELIGIBLE]: {
    Icon: X,
    className: 'bg-hub-urgent-surface text-hub-urgent-ink',
  },
};

export default function MatchResultCard({
  assessment,
  upcoming,
  supplier,
  conditionPath,
  loginHref,
  others,
  sources,
  documents,
  selfChecks,
  priceTierLabel,
  noticeHref,
  alertControl,
  warning,
}: Props) {
  const { tone, title, description, action, items, region } = matchSummary(assessment, {
    upcoming,
    hasSelfChecks: selfChecks.length > 0,
    priceTierLabel,
  });

  function sourceHref({ key }: AssessmentItem) {
    const source = sources[key];
    return (source && housingSourceLink(source, documents)?.href) ?? noticeHref;
  }

  return (
    <section
      id="housing-match"
      aria-labelledby="housing-match-heading"
      className="hub-card scroll-mt-4 overflow-hidden tabular-nums"
    >
      <div
        className={cn(
          'p-5 text-white sm:px-8 sm:py-7 lg:p-5',
          tone === MatchTone.BLOCKED ? 'bg-hub-ink' : 'bg-hub-filter-blue',
        )}
      >
        <p className="text-sm font-semibold">내 조건과 비교</p>
        <h2
          id="housing-match-heading"
          className="mt-3 text-[1.375rem] leading-snug font-extrabold tracking-tight"
        >
          {title}
        </h2>
        <p className="mt-1 text-[0.9375rem] leading-relaxed font-medium">{description}</p>
        {items.length > 0 && (
          <div aria-hidden="true" className="mt-3.5 flex gap-1">
            {items.toReversed().map(({ key, status }) => (
              <span key={key} className={cn('h-2 flex-1 rounded-full', segmentClass[status])} />
            ))}
          </div>
        )}
        {action && (
          <div className="mt-4 empty:hidden">
            <ActionControl
              action={action}
              conditionPath={conditionPath}
              others={others}
              sourceHref={sourceHref}
              alertControl={alertControl}
            />
          </div>
        )}
      </div>
      <div className="px-5 pt-2 pb-3 sm:px-8 sm:pb-5 lg:px-5 lg:pb-3">
        {warning}
        {items.length > 0 && (
          <ul className="divide-hub-canvas divide-y">
            {items.map((item) => (
              <MatchRow key={item.key} item={item} />
            ))}
          </ul>
        )}
        {tone !== MatchTone.BLOCKED && <SelfCheckList items={selfChecks} documents={documents} />}
        {region && <p className="mt-2 text-sm font-semibold">{regionText(region)}</p>}
        <p className="text-hub-muted mt-2 text-sm leading-relaxed">
          {loginHref ? '입력한' : '저장한'} 조건으로 미리 본 결과예요. 최종 자격은{' '}
          {withSubjectParticle(supplier || '공급기관')} 판단해요.
        </p>
        <Link href={conditionPath} className={textLinkClass}>
          조건 수정
          <ChevronRight aria-hidden="true" className="size-4" />
        </Link>
      </div>
      {loginHref && (
        <div className="bg-hub-filter-blue-surface px-5 pt-4 pb-2 sm:px-8 lg:px-5">
          <p className="text-sm leading-relaxed">
            지금 조건은 이 브라우저에만 있어요. 로그인하면 저장하고 새 공고 알림도 받을 수 있어요.
          </p>
          <Link href={loginHref} prefetch={false} className={textLinkClass}>
            로그인하고 저장
            <ChevronRight aria-hidden="true" className="size-4" />
          </Link>
        </div>
      )}
    </section>
  );
}

type ActionControlProps = Pick<Props, 'conditionPath' | 'others' | 'alertControl'> & {
  action: NonNullable<MatchSummary['action']>;
  sourceHref: (item: AssessmentItem) => string | null;
};

function ActionControl({
  action,
  conditionPath,
  others,
  sourceHref,
  alertControl,
}: ActionControlProps) {
  switch (action.kind) {
    case MatchAction.ALERT:
      return alertControl;
    case MatchAction.OTHERS:
      return (
        <Link href={others.href} className={actionClass}>
          {others.label}
        </Link>
      );
    case MatchAction.INPUT: {
      const step = action.item.missing && conditionStepOf(action.item.missing);
      return step === undefined ? (
        <Link href={conditionPath} className={actionClass}>
          내 조건 입력하기
        </Link>
      ) : (
        <Link href={`${conditionPath}&item=${step}`} className={actionClass}>
          {conditionQuestions[step].label} 입력하기
        </Link>
      );
    }
    case MatchAction.SOURCE: {
      const href = sourceHref(action.item);
      return (
        href && (
          <a href={href} target="_blank" rel="noreferrer" className={actionClass}>
            공고문에서 {action.item.label} 기준 보기
          </a>
        )
      );
    }
  }
}

function MatchRow({ item }: { item: AssessmentItem }) {
  const { label, status, reason, requirement, mine, missing, comparison } = item;
  const { Icon, className } = statusMarks[status];
  const unknown = status === AssessmentStatus.UNKNOWN;
  const value = mine ?? (unknown ? (missing ? '아직 몰라요' : '공고 확인') : null);
  return (
    <li className="grid grid-cols-[1.5rem_minmax(0,1fr)_fit-content(45%)] items-center gap-x-3 py-3">
      <span className={cn('grid size-6 place-items-center rounded-full', className)}>
        <Icon aria-hidden="true" className="size-4" strokeWidth={2.5} />
        <span className="sr-only">{status}</span>
      </span>
      <div className="min-w-0">
        <p className="text-[0.9375rem] leading-normal font-bold">{label}</p>
        <p className="text-hub-muted text-sm leading-normal">{requirement ?? reason}</p>
      </div>
      {value && (
        <p
          className={cn(
            'text-right text-[0.9375rem] font-bold',
            unknown && !mine && 'text-hub-muted',
            status === AssessmentStatus.INELIGIBLE && 'text-hub-urgent-ink',
          )}
        >
          {mine && <span className="sr-only">내 조건 </span>}
          {value}
        </p>
      )}
      {unknown && requirement && (
        <p className="text-hub-muted col-span-2 col-start-2 mt-0.5 text-sm leading-normal">
          {reasonText(item)}
        </p>
      )}
      {comparison && (
        <div className="col-span-2 col-start-2 mt-1.5">
          <ComparisonBar comparison={comparison} />
        </div>
      )}
    </li>
  );
}
