import Link from 'next/link';

import { ConditionStep } from '@/features/household-profiles/lib/conditionDraft';
import { benefitConditionChips } from '@/features/personalized-benefits/lib/benefitConditionChips';
import { personalizedBenefitsUrl } from '@/features/personalized-benefits/lib/benefitPaths';
import { BenefitAccountState } from '@/features/personalized-benefits/model/benefitViewer';
import BenefitRegionSelect from '@/features/personalized-benefits/ui/BenefitRegionSelect';

import type { HouseholdProfile } from '@/entities/household-profiles/model/types';

import { loginPath } from '@/shared/lib/auth/loginPath';

type Props = {
  profile: HouseholdProfile | null | undefined;
  profileError: boolean;
  accountState: BenefitAccountState;
  group: string;
  region: string;
};

const actionLink = 'text-hub-blue-ink font-bold hover:underline';

/** 맞춤 혜택에 쓴 조건을 한 줄로 보여주고, 적용할 지역을 고르게 한다. */
export default function BenefitConditionStrip({
  profile,
  profileError,
  accountState,
  group,
  region,
}: Props) {
  const active = accountState === BenefitAccountState.ACTIVE;
  return (
    <section
      aria-labelledby="benefit-conditions"
      className="hub-card flex flex-wrap items-center gap-x-5 gap-y-1 px-5 pt-2.5 pb-5 sm:px-7 lg:flex-nowrap lg:py-5"
    >
      <h2
        id="benefit-conditions"
        className="flex min-h-11 shrink-0 items-center text-lg font-bold tracking-tight sm:text-xl"
      >
        내 조건
      </h2>
      {active && (
        <Link
          href="/my-page#household-conditions"
          prefetch={false}
          className={`${actionLink} inline-flex min-h-11 shrink-0 items-center max-lg:ml-auto lg:order-2`}
        >
          {profile || profileError ? '수정' : '조건 입력'}
        </Link>
      )}
      <div className="w-full min-w-0 text-[0.9375rem] lg:w-auto">
        {accountState === BenefitAccountState.GUEST && (
          <p className="text-hub-muted">
            전국 혜택 후보를 보고 있어요.{' '}
            <Link className={actionLink} href={loginPath(personalizedBenefitsUrl(group, ''))}>
              로그인
            </Link>
            하면 거주지 혜택과 가구 자격을 확인할 수 있어요.
          </p>
        )}
        {accountState === BenefitAccountState.UNAVAILABLE && (
          <p className="text-hub-muted">
            전국 혜택 후보를 보고 있어요. 가구 판정은 활성 계정에서 이용할 수 있어요.
          </p>
        )}
        {active && profileError && <p role="status">가구 조건을 불러오지 못했어요.</p>}
        {active && !profile && !profileError && (
          <p className="text-hub-muted">조건을 저장하면 우리 지역 혜택도 확인할 수 있어요.</p>
        )}
        {profile && (
          <ul aria-label="저장한 조건" className="flex flex-wrap gap-1.5">
            {benefitConditionChips(profile).map((condition) => (
              <li
                key={condition}
                className="bg-hub-filter-blue-surface text-hub-blue-ink rounded-lg px-2.5 py-1.5 text-sm font-semibold"
              >
                {condition}
              </li>
            ))}
          </ul>
        )}
        {profile && !profile.desired_regions.length && (
          <p className="text-hub-muted mt-1.5 text-sm">
            <Link
              className={`${actionLink} inline-flex min-h-11 items-center`}
              href={`/my-page/conditions?item=${ConditionStep.REGION}`}
              prefetch={false}
            >
              희망 지역 추가
            </Link>
            하면 이사 후 받을 혜택도 볼 수 있어요.
          </p>
        )}
      </div>
      {!!profile?.desired_regions.length && (
        <div className="w-full pt-2.5 lg:order-3 lg:ml-auto lg:w-auto lg:shrink-0 lg:pt-0">
          <BenefitRegionSelect
            region={region}
            desiredRegions={profile.desired_regions}
            group={group}
          />
        </div>
      )}
    </section>
  );
}
