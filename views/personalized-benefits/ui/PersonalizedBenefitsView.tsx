import Link from 'next/link';

import BenefitTabs, { BenefitTab } from '@/widgets/benefit-navigation/ui/BenefitTabs';
import BenefitResults from '@/widgets/benefit-results/ui/BenefitResults';

import { personalizedBenefitsUrl } from '@/features/personalized-benefits/lib/benefitPaths';
import type { BenefitAccountState } from '@/features/personalized-benefits/model/benefitViewer';

import {
  type BenefitCandidate,
  type BenefitContext,
  BenefitGroup,
  BenefitMode,
} from '@/entities/benefits/model/personalizedBenefits';

import PageHeading from '@/shared/ui/PageHeading';

import BenefitConditionStrip from './BenefitConditionStrip';

type HomeContext = Exclude<BenefitContext, { mode: typeof BenefitMode.NOTICE }>;
type Props = {
  candidates: BenefitCandidate[] | null;
  context: HomeContext;
  asOf: string;
  group: string;
  accountState: BenefitAccountState;
  profileError: boolean;
};

export const benefitGroupTabs = [
  ['', '전체'],
  [BenefitGroup.HOUSING, '주거비·주거'],
  [BenefitGroup.LIFE, '생활'],
] as const;

export default function PersonalizedBenefitsView({
  candidates,
  context,
  asOf,
  group,
  accountState,
  profileError,
}: Props) {
  const region = context.mode === BenefitMode.MOVE ? context.region : '';

  return (
    <main className="hub-page">
      <div className="hub-container hub-page-content">
        <PageHeading title="지원 혜택">
          <BenefitTabs current={BenefitTab.PERSONAL} />
        </PageHeading>
        <div className="grid gap-3 sm:gap-4">
          <BenefitConditionStrip
            profile={context.profile}
            profileError={profileError}
            accountState={accountState}
            group={group}
            region={region}
          />
          <section aria-labelledby="benefit-results" className="hub-card p-5 sm:p-7">
            <h2 id="benefit-results" className="text-lg font-bold tracking-tight sm:text-xl">
              {region ? `${region.replace('|', ' ')} · 이사 후 검토` : '현재 조건의 혜택'}
            </h2>
            {region && (
              <p className="text-hub-muted mt-2 text-sm">
                전입, 연속 거주 기간 등 이사 후 충족해야 할 조건은 공식 안내에서 확인하세요.
              </p>
            )}
            <nav aria-label="혜택 유형" className="mt-4 mb-1 flex flex-wrap gap-2">
              {benefitGroupTabs.map(([value, label]) => (
                <Link
                  key={value}
                  href={personalizedBenefitsUrl(value, region)}
                  prefetch={false}
                  aria-current={group === value ? 'page' : undefined}
                  className="bg-hub-filter-surface text-hub-muted hover:bg-hub-filter-hover aria-[current]:bg-hub-ink inline-flex min-h-11 items-center rounded-full px-4 text-sm font-semibold aria-[current]:font-bold aria-[current]:text-white"
                >
                  {label}
                </Link>
              ))}
            </nav>
            {candidates ? (
              <BenefitResults
                candidates={candidates}
                context={context}
                scope={region ? { mode: BenefitMode.MOVE, region } : { mode: BenefitMode.CURRENT }}
                asOf={asOf}
              />
            ) : (
              <p role="status" className="text-hub-muted py-4 text-sm">
                혜택 카탈로그를 불러오지 못했어요. 잠시 후 다시 열어 주세요.
              </p>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
