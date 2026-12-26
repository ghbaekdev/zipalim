import 'server-only';

import { createAdminClient } from '@/shared/lib/supabase/createAdminClient';

import { currentSido } from '../lib/currentSido';
import { housingApplicationPeriod } from '../lib/housingApplicationPeriod';
import { HOUSING_DETAIL_SCHEMA, type HousingDetail } from '../model/housingDetail';
import type { MyhomeCatalogItem } from '../model/myhomeCatalog';

const timestamp = (value: number | null) => (value === null ? null : new Date(value).toISOString());

/** 검사를 통과한 결과를 공고의 현재 상세로 저장한다. */
export async function publishHousingDetail(
  notice: MyhomeCatalogItem,
  version: string,
  result: HousingDetail,
) {
  const { facts } = result;
  const period = housingApplicationPeriod(notice, facts);
  const { error } = await createAdminClient()
    .from('housing_notice_details')
    .upsert({
      notice_slug: notice.slug,
      document_version: version,
      schema_version: HOUSING_DETAIL_SCHEMA,
      result,
      organized_at: new Date().toISOString(),
      regions: facts.regions.map(({ sido, sigungu }) =>
        [currentSido(sido), sigungu].filter(Boolean).join('|'),
      ),
      tenure: facts.tenure,
      target_groups: facts.targetGroups,
      application_opens_at: timestamp(period.opensAt),
      application_closes_at: timestamp(period.closesAt),
      deposit_min_krw: facts.costs.depositMinKrw,
      deposit_max_krw: facts.costs.depositMaxKrw,
      monthly_rent_min_krw: facts.costs.monthlyRentMinKrw,
      monthly_rent_max_krw: facts.costs.monthlyRentMaxKrw,
      quality: null,
    });
  if (error) throw new Error(`공고 상세 게시 실패: ${error.message}`);
}
