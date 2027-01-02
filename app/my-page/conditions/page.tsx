import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';

import HouseholdConditionsView from '@/views/household-conditions/ui/HouseholdConditionsView';

import { withdrawalStatusPath } from '@/features/account-withdrawals/lib/withdrawalPaths';
import {
  type ConditionDraft,
  conditionSteps,
  reviewStep,
} from '@/features/household-profiles/lib/conditionDraft';
import { ConditionsOrigin } from '@/features/household-profiles/lib/conditionsOrigin';
import { countRemainingRentals } from '@/features/household-profiles/model/countRemainingRentals';
import ConditionFlowVisit from '@/features/household-profiles/ui/ConditionFlowVisit';
import HouseholdProfileForm from '@/features/household-profiles/ui/HouseholdProfileForm';
import HouseholdProfileFormSkeleton from '@/features/household-profiles/ui/HouseholdProfileFormSkeleton';
import {
  CONDITIONS_ON,
  housingSearchParams,
} from '@/features/housing-filters/lib/housingSearchParams';

import { isWithdrawalPending } from '@/entities/account-withdrawals/api/isWithdrawalPending';
import { getCurrentAccount } from '@/entities/accounts/api/getCurrentAccount';
import { getGuestConditions } from '@/entities/household-profiles/api/getGuestConditions';
import { getHouseholdConditionDraft } from '@/entities/household-profiles/api/getHouseholdConditionDraft';
import { getHouseholdProfile } from '@/entities/household-profiles/api/getHouseholdProfile';

export const metadata: Metadata = { title: '내 조건 입력', robots: { index: false } };

type Props = Pick<PageProps<'/my-page/conditions'>, 'searchParams'>;

export default function ConditionsPage({ searchParams }: Props) {
  return (
    <HouseholdConditionsView>
      <Suspense fallback={<HouseholdProfileFormSkeleton />}>
        <ConditionsContent searchParams={searchParams} />
      </Suspense>
    </HouseholdConditionsView>
  );
}

async function ConditionsContent({ searchParams }: Props) {
  const [account, params] = await Promise.all([getCurrentAccount(), searchParams]);
  const filters = housingSearchParams({
    get: (key) => (typeof params[key] === 'string' ? params[key] : null),
  });
  const fromHousing = params.from === ConditionsOrigin.HOUSING;
  // 지도·캘린더에서 왔으면 그 화면의 검색 조건을 `back`으로 받아 그대로 돌아간다.
  const origin =
    params.from === ConditionsOrigin.MAP || params.from === ConditionsOrigin.CALENDAR
      ? params.from
      : undefined;
  const back = new URLSearchParams(
    origin && typeof params.back === 'string' && params.back.length <= 1024 ? params.back : '',
  );
  const notice =
    fromHousing &&
    typeof params.notice === 'string' &&
    /^(rent|sale|sh|gh|lh|soco|gh-apply-[0-9]+)-[0-9]+$/.test(params.notice)
      ? params.notice
      : undefined;
  const housingPath = notice ? `/housing/${notice}` : '/housing';
  const item =
    typeof params.item === 'string' && /^\d{1,2}$/.test(params.item)
      ? Number(params.item)
      : undefined;
  const editParams = new URLSearchParams(filters);
  if (fromHousing) editParams.set('from', ConditionsOrigin.HOUSING);
  if (origin) {
    editParams.set('from', origin);
    if (back.size) editParams.set('back', back.toString());
  }
  if (notice) editParams.set('notice', notice);
  if (item !== undefined) editParams.set('item', String(item));
  const editPath = `/my-page/conditions${editParams.size ? `?${editParams}` : ''}`;
  if (account && (await isWithdrawalPending())) redirect(withdrawalStatusPath);
  // 로그인하지 않았으면 이 브라우저에 담아 둔 조건과 초안으로 연다.
  const { draft, profile } = account
    ? {
        draft: await getHouseholdConditionDraft<ConditionDraft>(account.id).catch(() => undefined),
        profile: await getHouseholdProfile(account.id).catch(() => undefined),
      }
    : await getGuestConditions<ConditionDraft>().then(({ profile, ...draft }) => ({
        draft,
        profile,
      }));
  if (profile === undefined || draft === undefined) {
    return (
      <p role="alert" className="py-10">
        저장한 조건을 불러오지 못했어요. 잠시 후 다시 열어 주세요.
      </p>
    );
  }
  const returnSearch = filters.size ? `?${filters}` : '';
  // 목록에서 조건을 입력하러 왔으면 저장한 뒤 바로 내 조건으로 검색한다.
  if (!notice) filters.set('conditions', CONDITIONS_ON);
  // 마이페이지는 로그인해야 열리므로 로그인하지 않았으면 공고 목록으로 돌아간다.
  const toHousing = fromHousing || !account;
  // 조건이 없을 때 켜 두면 공고가 모두 사라지므로 나갈 때는 끄고, 저장한 뒤에는 켠다.
  back.delete('conditions');
  const exitPath = origin
    ? `/${origin}${back.size ? `?${back}` : ''}`
    : toHousing
      ? `${housingPath}${returnSearch}`
      : '/my-page#household-conditions';
  back.set('conditions', CONDITIONS_ON);
  const afterSave = origin
    ? `/${origin}?${back}`
    : toHousing
      ? `${housingPath}${filters.size ? `?${filters}` : ''}${notice ? '#housing-match' : '#my-conditions'}`
      : '/my-page#household-conditions';
  const editItem =
    item !== undefined && item < reviewStep && conditionSteps(profile).includes(item)
      ? item
      : undefined;
  return (
    <>
      <ConditionFlowVisit />
      <HouseholdProfileForm
        // 다른 탭에서 로그인하거나 로그아웃했으면 새 폼으로 다시 연다.
        key={`${account ? 'account' : 'guest'}:${draft.version}:${editItem}`}
        applied={profile}
        initialDraft={draft.draft}
        initialVersion={draft.version}
        initialRemaining={
          editItem === undefined ? await countRemainingRentals(profile, draft.draft) : null
        }
        item={editItem}
        exitPath={exitPath}
        exitLabel={
          origin === ConditionsOrigin.MAP
            ? '지도로'
            : origin === ConditionsOrigin.CALENDAR
              ? '캘린더로'
              : toHousing
                ? notice
                  ? '공고 상세로'
                  : '공고 목록으로'
                : '마이페이지로'
        }
        afterSave={afterSave}
        editPath={editPath}
        origin={origin ?? (fromHousing ? ConditionsOrigin.HOUSING : 'direct')}
        guest={!account}
      />
    </>
  );
}
