import { useBenefitDetail } from '@/features/benefit-details/model/useBenefitDetail';

import { formatBenefitAmount } from '@/entities/benefits/lib/formatBenefitAmount';
import {
  type Benefit,
  type EligibilityScope,
  EligibilityScopeLabel,
  IncomeKind,
  BenefitTagLabel as TAG,
} from '@/entities/benefits/model/types';

import Button from '@/shared/ui/Button';
import Skeleton from '@/shared/ui/Skeleton';

type Props = { serviceId: string; audienceBadge: string | false };
type ContentProps = { benefit: Benefit; audienceBadge: string | false };
type RowProps = { k: string; v?: string | null };

/** 펼친 혜택의 조건·기관·신청 방법. 처음 펼칠 때 받는다. */
export default function BenefitDetails({ serviceId, audienceBadge }: Props) {
  const { benefit, failed, retry } = useBenefitDetail(serviceId);

  if (failed) {
    return (
      <div
        role="alert"
        className="flex flex-wrap items-center justify-between gap-3 pb-6 text-sm sm:px-5"
      >
        <p>자세한 내용을 불러오지 못했어요.</p>
        <Button
          type="button"
          variant="secondary"
          className="min-h-11 cursor-pointer rounded-xl px-4 font-semibold"
          onClick={retry}
        >
          다시 시도
        </Button>
      </div>
    );
  }
  if (!benefit) {
    return (
      <div role="status" className="grid max-w-3xl gap-3 pb-6 sm:px-5">
        <span className="sr-only">자세한 내용을 불러오는 중이에요.</span>
        <Skeleton className="h-5 w-full" />
        <Skeleton className="h-5 w-4/5" />
        <Skeleton className="h-5 w-3/5" />
      </div>
    );
  }
  return <BenefitContent benefit={benefit} audienceBadge={audienceBadge} />;
}

function BenefitContent({ benefit: b, audienceBadge }: ContentProps) {
  const scope = (s: EligibilityScope | null) => (s ? ` (${EligibilityScopeLabel[s]})` : '');
  const income =
    b.income_kind === IncomeKind.MEDIAN_PCT && b.income_max_median_pct
      ? `중위소득 ${b.income_max_median_pct}% 이하`
      : b.income_kind === IncomeKind.ANNUAL_KRW && b.income_max_annual_krw
        ? `연소득 ${formatBenefitAmount(b.income_max_annual_krw)} 이하`
        : b.income_kind === IncomeKind.OTHER
          ? '소득기준 있음'
          : null;

  return (
    <div className="grid max-w-3xl gap-4 pb-6 sm:px-5">
      {b.summary && <p className="text-hub-muted leading-relaxed">{b.summary}</p>}
      {b.stale_suspect && <p className="text-hub-warning text-sm font-medium">정보 확인 필요</p>}
      <dl className="text-hub-muted space-y-2 text-sm leading-relaxed">
        <Row
          k="지원 조건"
          v={[
            b.marriage_max_years !== null && `혼인 ${b.marriage_max_years}년 이내`,
            b.prospective_allowed && '예비부부 가능',
            (b.age_min !== null || b.age_max !== null) &&
              `${b.age_min ?? ''}~${b.age_max ?? ''}세${scope(b.eligibility.age?.scope ?? null)}`,
            income,
            b.homeless_required && '무주택',
            b.residency_required &&
              `거주${b.residency_min_months ? ` ${b.residency_min_months}개월+` : ''}${scope(b.residency_scope)}`,
          ]
            .filter(Boolean)
            .join(' · ')}
        />
        <Row
          k="분류"
          v={[...b.tags.map((tag) => TAG[tag] ?? tag), audienceBadge].filter(Boolean).join(' · ')}
        />
        <Row k="기관" v={b.org_name} />
        <Row k="금액" v={b.amount_text} />
        <Row k="거주" v={b.eligibility.residency?.text} />
        <Row
          k="혼인"
          v={[b.eligibility.marriage?.basis, b.eligibility.marriage?.prospective_text]
            .filter(Boolean)
            .join(' / ')}
        />
        <Row k="소득" v={b.eligibility.income?.text} />
        <Row k="주택" v={b.eligibility.housing_limits} />
        <Row k="기타" v={b.eligibility.other?.join(' · ')} />
        <Row k="신청" v={[b.application.text, b.application.method].filter(Boolean).join(' / ')} />
        <Row k="검수 메모" v={b.review.notes} />
      </dl>
      <div className="flex flex-wrap gap-4 text-sm">
        {b.detail_url && (
          <a
            href={b.detail_url}
            target="_blank"
            rel="noreferrer"
            className="text-hub-blue-ink flex min-h-11 items-center font-bold hover:underline"
          >
            보조금24 원문
          </a>
        )}
        {b.application.online_url && (
          <a
            href={b.application.online_url}
            target="_blank"
            rel="noreferrer"
            className="text-hub-blue-ink flex min-h-11 items-center font-bold hover:underline"
          >
            온라인 신청
          </a>
        )}
      </div>
    </div>
  );
}

function Row({ k, v }: RowProps) {
  if (!v) return null;
  return (
    <div className="flex gap-2">
      <dt className="text-hub-ink w-16 shrink-0 font-medium">{k}</dt>
      <dd>{v}</dd>
    </div>
  );
}
