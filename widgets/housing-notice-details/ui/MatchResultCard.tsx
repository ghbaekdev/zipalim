import { ChevronRight } from 'lucide-react';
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
import { MatchTone } from '@/entities/housing-notices/model/noticeMatch';

import { cn } from '@/shared/lib/cn';

import { MatchAction, matchSummary, regionText, withPriceTier } from '../lib/matchSummary';
import type { MatchSummary } from '../lib/matchSummary';
import { trackAction, trackSummary } from '../lib/trackSummary';
import type { TrackMatch } from '../lib/trackTexts';
import { withSubjectParticle } from '../lib/withSubjectParticle';
import MatchGroupHeading from './MatchGroupHeading';
import MatchRow from './MatchRow';
import SelfCheckList from './SelfCheckList';
import TrackMatchCard from './TrackMatchCard';

type Props = {
  assessment: HousingAssessment;
  /** 공급 유형마다 비교한 결과. 있으면 공고 전체의 결론과 항목을 대신한다. */
  tracks: TrackMatch[];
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
  'text-hub-blue-ink inline-flex min-h-13 w-full max-w-sm items-center justify-center rounded-[0.875rem] bg-white px-4 py-2 text-center font-bold hover:shadow-lg focus-visible:outline-white motion-safe:transition-shadow';

const textLinkClass =
  'text-hub-blue-ink inline-flex min-h-11 items-center gap-0.5 text-[0.9375rem] font-bold hover:underline';

/** 먼저 봐야 하는 결과부터 */
const groups = [
  { status: AssessmentStatus.INELIGIBLE, title: '맞지 않는 조건' },
  { status: AssessmentStatus.UNKNOWN, title: '확인이 필요한 조건' },
  { status: AssessmentStatus.ELIGIBLE, title: '맞는 조건' },
];

export default function MatchResultCard({
  assessment,
  tracks,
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
  const hasSelfChecks = selfChecks.length > 0;
  const hasTracks = tracks.length > 0;
  const whole = matchSummary(assessment, { upcoming, hasSelfChecks, priceTierLabel });
  const byTrack = hasTracks && trackSummary(tracks, { hasSelfChecks });
  const { tone, title, description, action, items, region } = byTrack
    ? {
        ...byTrack,
        description: withPriceTier(byTrack, priceTierLabel),
        action: trackAction(tracks, upcoming),
        items: [],
        region: whole.region,
      }
    : whole;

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
          tone === MatchTone.BLOCKED ? 'bg-hub-ink' : 'bg-primary',
        )}
      >
        <p className="text-[0.9375rem] font-bold">내 조건과 비교</p>
        <h2
          id="housing-match-heading"
          className="mt-3 text-[1.375rem] leading-snug font-extrabold tracking-tight"
        >
          {title}
        </h2>
        <p className="mt-1 leading-relaxed font-semibold">{description}</p>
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
        {groups.map(({ status, title: groupTitle }) => {
          const members = items.filter((item) => item.status === status);
          return (
            members.length > 0 && (
              <div key={status}>
                <MatchGroupHeading title={groupTitle} count={members.length} status={status} />
                <ul className="divide-hub-canvas divide-y">
                  {members.map((item) => (
                    <MatchRow key={item.key} item={item} />
                  ))}
                </ul>
              </div>
            )
          );
        })}
        {hasTracks && <TrackMatchCard tracks={tracks} documents={documents} />}
        {tone !== MatchTone.BLOCKED && (
          <SelfCheckList
            title={hasTracks ? '공고 전체에서 확인할 조건' : undefined}
            items={selfChecks}
            documents={documents}
          />
        )}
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
