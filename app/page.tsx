import { cache, Suspense } from 'react';

import BenefitsPreview from '@/views/support-hubs/ui/BenefitsPreview';
import BenefitsPreviewLoading from '@/views/support-hubs/ui/BenefitsPreviewLoading';
import HomeHeadline from '@/views/support-hubs/ui/HomeHeadline';
import HousingMatchCard from '@/views/support-hubs/ui/HousingMatchCard';
import SavedNoticesCard from '@/views/support-hubs/ui/SavedNoticesCard';
import SupportHubView from '@/views/support-hubs/ui/SupportHubView';

import { homeHeadline } from '@/widgets/home-highlights/lib/homeHeadline';
import { pickHomeHighlights } from '@/widgets/home-highlights/lib/pickHomeHighlights';
import HighlightsLoading from '@/widgets/home-highlights/ui/HighlightsLoading';
import HighlightsPreview from '@/widgets/home-highlights/ui/HighlightsPreview';

import { conditionChips } from '@/features/household-profiles/lib/conditionChips';

import { getCurrentAccount } from '@/entities/accounts/api/getCurrentAccount';
import { getBenefits } from '@/entities/benefits/api/getBenefits';
import { BenefitRelevance } from '@/entities/benefits/model/types';
import { getViewerHouseholdProfile } from '@/entities/household-profiles/api/getViewerHouseholdProfile';
import { getHousingBriefs } from '@/entities/housing-notices/api/getHousingBriefs';
import { getHousingDetails } from '@/entities/housing-notices/api/getHousingDetails';
import { getMyhomeCatalog } from '@/entities/housing-notices/api/getMyhomeCatalog';
import { ApplicationStatus } from '@/entities/housing-notices/model/applicationStatus';
import { getSaleSnapshot } from '@/entities/sale-notices/api/getSaleSnapshot';
import { SaleStatus } from '@/entities/sale-notices/model/types';
import { getSavedHousingNotices } from '@/entities/saved-housing-notices/api/getSavedHousingNotices';
import { toSavedNoticeRows } from '@/entities/saved-housing-notices/lib/toSavedNoticeRows';

import { requestTime } from './_lib/requestTime';
import { pageMetadata, siteDescription, siteTitle } from './_lib/seo';

export const metadata = pageMetadata('/', siteTitle, siteDescription);

/** 홈의 저장한 공고 카드에 보여주는 줄 수 */
const SAVED_LIMIT = 3;

export default function Home() {
  return (
    <SupportHubView
      headline={
        <Suspense fallback={<HomeHeadline />}>
          <Headline />
        </Suspense>
      }
      housingMatch={
        <Suspense fallback={<HousingMatchCard />}>
          <HousingMatch />
        </Suspense>
      }
      highlights={
        // 저장한 공고와 공고 카드가 함께 나타나야 아래 카드가 밀리지 않는다.
        <Suspense fallback={<HighlightsLoading />}>
          <SavedNotices />
          <Highlights />
        </Suspense>
      }
      benefits={
        <Suspense fallback={<BenefitsPreviewLoading />}>
          <RecentBenefits />
        </Suspense>
      }
    />
  );
}

async function Headline() {
  const notices = await homeNotices();
  return <HomeHeadline title={homeHeadline(notices?.groups ?? null)} />;
}

async function HousingMatch() {
  const household = await currentHousehold();
  return <HousingMatchCard conditions={household ? conditionChips(household) : undefined} />;
}

async function Highlights() {
  const notices = await homeNotices();
  if (!notices) return <HighlightsPreview groups={null} />;
  return <HighlightsPreview partial={notices.partial} groups={notices.groups} />;
}

/** 로그인한 사람이 저장한 공고 가운데 접수가 끝나지 않은 것. 없거나 못 불러오면 카드를 그리지 않는다. */
async function SavedNotices() {
  const rows = await savedRows();
  if (!rows.length) return null;
  return <SavedNoticesCard notices={rows.slice(0, SAVED_LIMIT)} total={rows.length} />;
}

async function savedRows() {
  try {
    const account = await getCurrentAccount();
    if (!account) return [];
    const saved = await getSavedHousingNotices(account.id);
    if (!saved.length) return [];
    const [now, catalog, facts, snapshot, briefs] = await homeSources();
    return toSavedNoticeRows(saved, catalog, facts, now, snapshot, briefs).filter(
      ({ status }) => status !== ApplicationStatus.CLOSED && status !== SaleStatus.CLOSED,
    );
  } catch {
    return [];
  }
}

async function RecentBenefits() {
  const benefits = await getBenefits().catch(() => null);
  const previews = benefits
    ?.filter((item) => item.relevance === BenefitRelevance.CORE && !item.stale_suspect)
    .slice(0, 4);
  return <BenefitsPreview benefits={previews ?? null} />;
}

const currentHousehold = cache(async function currentHousehold() {
  try {
    const account = await getCurrentAccount();
    return await getViewerHouseholdProfile(account?.id);
  } catch {
    return null;
  }
});

/** 임대와 분양 가운데 한쪽만 불러와도 받은 쪽 공고를 쓴다. */
const homeSources = cache(async function homeSources() {
  // 공고 목록이 페이지 캐시에 하루 동안 굳지 않게, 요청을 받은 뒤에 읽는다.
  const now = await requestTime();
  const [catalog, facts, snapshot, briefs] = await Promise.all([
    getMyhomeCatalog().catch(() => null),
    getHousingDetails().catch(() => []),
    getSaleSnapshot().catch(() => null),
    getHousingBriefs().catch(() => []),
  ]);
  return [now, catalog, facts, snapshot, briefs] as const;
});

/** 첫 문장과 공고 카드가 같은 묶음을 쓴다. 임대와 분양을 모두 못 불러오면 null이다. */
const homeNotices = cache(async function homeNotices() {
  const [[now, catalog, facts, snapshot, briefs], household] = await Promise.all([
    homeSources(),
    currentHousehold(),
  ]);
  if (!catalog && !snapshot) return null;
  return {
    partial: !catalog || !snapshot,
    groups: pickHomeHighlights({
      catalog: catalog?.notices ?? null,
      facts,
      briefs,
      snapshot,
      household,
      now,
    }),
  };
});
