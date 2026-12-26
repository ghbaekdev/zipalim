import type { BenefitScope } from '@/features/personalized-benefits/model/assessBenefit';
import BenefitAssessmentDetails from '@/features/personalized-benefits/ui/BenefitAssessmentDetails';
import BenefitQuestionsForm from '@/features/personalized-benefits/ui/BenefitQuestionsForm';

import { evaluateBenefit } from '@/entities/benefits/lib/evaluateBenefit';
import { getBenefitRule } from '@/entities/benefits/model/benefitRules';
import {
  type BenefitCandidate,
  type BenefitContext,
  BenefitDecision,
  BenefitMode,
} from '@/entities/benefits/model/personalizedBenefits';
import { BenefitCategoryLabel } from '@/entities/benefits/model/types';

type Props = {
  candidates: BenefitCandidate[];
  context: BenefitContext;
  scope: BenefitScope;
  asOf: string;
};

export default function BenefitResults({ candidates, context, scope, asOf }: Props) {
  const rows = candidates.map((candidate) => ({
    ...candidate,
    assessment: evaluateBenefit(candidate.benefit, context, asOf),
  }));
  const available = rows.filter(({ assessment }) => assessment.status !== BenefitDecision.UNMET);
  const unmet = rows.filter(({ assessment }) => assessment.status === BenefitDecision.UNMET);
  const isReference = context.mode === BenefitMode.NOTICE && context.referenceOnly;

  function renderRow({ benefit, addressRoles, assessment }: (typeof rows)[number]) {
    const rule = getBenefitRule(benefit.service_id);
    const source = rule?.primaryUrl ?? benefit.detail_url;
    const canAssess =
      rule &&
      context.profile &&
      !isReference &&
      asOf >= rule.reviewedOn &&
      asOf <= rule.reviewBy &&
      !benefit.stale_suspect &&
      benefit.source_hash === rule.sourceHash;
    return (
      <li
        key={benefit.service_id}
        className="border-hub-canvas space-y-2 border-b py-5 last:border-0"
      >
        <p className="text-hub-muted text-xs font-medium">
          {[benefit.sigungu ?? benefit.sido ?? '전국', BenefitCategoryLabel[benefit.category]].join(
            ' · ',
          )}
          {addressRoles.length > 0 &&
            ` · ${addressRoles.map((role) => (role === 'applicant' ? '신청인 주소' : '배우자 주소')).join('·')}`}
        </p>
        <h3 className="text-base font-bold">{benefit.name}</h3>
        {benefit.summary && (
          <p className="text-hub-muted text-sm leading-relaxed">{benefit.summary}</p>
        )}
        {canAssess ? (
          <BenefitQuestionsForm
            key={JSON.stringify(scope)}
            id={rule.id}
            scope={scope}
            original={assessment}
            asOf={asOf}
          />
        ) : (
          <BenefitAssessmentDetails assessment={assessment} />
        )}
        <div className="-mb-3 flex flex-wrap items-center gap-x-4 text-sm">
          {source && (
            <a
              href={source}
              target="_blank"
              rel="noreferrer"
              className="text-hub-blue-ink flex min-h-11 items-center font-bold hover:underline"
            >
              공식 안내
            </a>
          )}
          {rule && (
            <>
              <a
                href={rule.supportingUrl}
                target="_blank"
                rel="noreferrer"
                className="text-hub-muted flex min-h-11 items-center underline underline-offset-4"
              >
                추가 근거
              </a>
              <span className="text-hub-muted">검토일 {rule.reviewedOn}</span>
            </>
          )}
        </div>
      </li>
    );
  }

  return (
    <>
      {rows.length === 0 && (
        <p className="text-hub-muted py-5 text-sm">
          현재 카탈로그에서 해당 조건의 혜택을 찾지 못했어요.
        </p>
      )}
      {available.length > 0 && <ul>{available.map(renderRow)}</ul>}
      {unmet.length > 0 && (
        <details className="border-hub-canvas mt-2 border-t py-3">
          <summary className="cursor-pointer text-sm font-semibold">
            조건 미충족 혜택 {unmet.length}건 보기
          </summary>
          <ul>{unmet.map(renderRow)}</ul>
        </details>
      )}
    </>
  );
}
