import { headers } from 'next/headers';
import { redirect } from 'next/navigation';

import MyPageView from '@/views/my-pages/ui/MyPageView';

import { withdrawalStatusPath } from '@/features/account-withdrawals/lib/withdrawalPaths';
import { feedLinks } from '@/features/calendar-feeds/lib/feedLinks';
import { isAppleDevice } from '@/features/calendar-feeds/lib/isAppleDevice';
import CalendarFeedPanel from '@/features/calendar-feeds/ui/CalendarFeedPanel';
import type { ConditionDraft } from '@/features/household-profiles/lib/conditionDraft';
import AlertSettingsPanel from '@/features/push-alerts/ui/AlertSettingsPanel';

import { isWithdrawalPending } from '@/entities/account-withdrawals/api/isWithdrawalPending';
import { getCurrentAccount } from '@/entities/accounts/api/getCurrentAccount';
import { getCalendarFeedToken } from '@/entities/calendar-feeds/api/getCalendarFeedToken';
import { getHouseholdConditionDraft } from '@/entities/household-profiles/api/getHouseholdConditionDraft';
import { getHouseholdProfile } from '@/entities/household-profiles/api/getHouseholdProfile';
import { getHousingBriefs } from '@/entities/housing-notices/api/getHousingBriefs';
import { getHousingDetails } from '@/entities/housing-notices/api/getHousingDetails';
import { getMyhomeCatalog } from '@/entities/housing-notices/api/getMyhomeCatalog';
import { getAlertSettings } from '@/entities/push-alerts/api/getAlertSettings';
import { getSaleSnapshot } from '@/entities/sale-notices/api/getSaleSnapshot';
import { getSavedHousingNotices } from '@/entities/saved-housing-notices/api/getSavedHousingNotices';
import { toSavedNoticeRows } from '@/entities/saved-housing-notices/lib/toSavedNoticeRows';

import { loginPath } from '@/shared/lib/auth/loginPath';

import { requestTime } from '../../_lib/requestTime';
import { siteOrigin } from '../../_lib/seo';

/** 캘린더 주소의 앞부분. 운영 주소가 없으면 요청의 host로 만든다. */
async function requestOrigin() {
  if (siteOrigin) return siteOrigin;
  const host = (await headers()).get('host') ?? 'localhost:3000';
  const local = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host);
  return `${local ? 'http' : 'https'}://${host}`;
}

export default async function AccountPage() {
  const account = await getCurrentAccount();
  if (!account) redirect(loginPath());
  if (await isWithdrawalPending()) redirect(withdrawalStatusPath);

  const [household, saved, catalog, draft, details, briefs, sales, alerts, feed] =
    await Promise.allSettled([
      getHouseholdProfile(account.id),
      getSavedHousingNotices(account.id),
      getMyhomeCatalog(),
      getHouseholdConditionDraft<ConditionDraft>(account.id),
      getHousingDetails(),
      getHousingBriefs(),
      getSaleSnapshot(),
      getAlertSettings(account.id),
      getCalendarFeedToken(account.id),
    ]);

  const snapshot = catalog.status === 'fulfilled' ? catalog.value : undefined;
  const savedNotices = saved.status === 'fulfilled' ? saved.value : undefined;
  const now = savedNotices?.length ? await requestTime() : 0;
  const savedRows =
    savedNotices &&
    toSavedNoticeRows(
      savedNotices,
      snapshot,
      details.status === 'fulfilled' ? details.value : [],
      now,
      sales.status === 'fulfilled' ? sales.value : undefined,
      briefs.status === 'fulfilled' ? briefs.value : [],
    );

  const feedToken = feed.status === 'fulfilled' ? feed.value : undefined;
  const links =
    feedToken === undefined || feedToken === null
      ? feedToken
      : feedLinks(await requestOrigin(), feedToken);

  return (
    <MyPageView
      provider={account.provider}
      draftVersion={
        draft.status === 'fulfilled' ? draft.value.draft && draft.value.version : undefined
      }
      saved={savedRows}
      household={household.status === 'fulfilled' ? household.value : undefined}
      alerts={
        <AlertSettingsPanel
          settings={alerts.status === 'fulfilled' ? alerts.value : undefined}
          hasRegions={
            household.status === 'fulfilled' && Boolean(household.value?.desired_regions.length)
          }
          publicKey={process.env.VAPID_PUBLIC_KEY ?? null}
        />
      }
      calendar={
        <CalendarFeedPanel
          links={links}
          appleCalendar={isAppleDevice((await headers()).get('user-agent'))}
        />
      }
    />
  );
}
