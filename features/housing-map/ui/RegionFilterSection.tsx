import { X } from 'lucide-react';
import { useState } from 'react';

import { compareProvince } from '@/shared/lib/geo/compareProvince';
import { shortRegion } from '@/shared/lib/geo/shortRegion';
import { toggleRegion } from '@/shared/lib/geo/toggleRegion';

import { filterMapNotices } from '../lib/filterMapNotices';
import { MapFilterSection } from '../lib/mapFilterOptions';
import type { MapFilters } from '../lib/mapSearchParams';
import type { MapNotice } from '../model/types';
import ChoiceGrid from './ChoiceGrid';
import FilterSection from './FilterSection';

type Props = {
  notices: MapNotice[];
  draft: MapFilters;
  onChange: (regions: string[]) => void;
};

export default function RegionFilterSection({ notices, draft, onChange }: Props) {
  const byProvince = new Map<string, Set<string>>();
  for (const notice of notices) {
    for (const region of notice.regions) {
      const [province, district] = region.split('|');
      const districts = byProvince.get(province) ?? new Set<string>();
      if (district) districts.add(district);
      byProvince.set(province, districts);
    }
  }
  // 고른 값이 지금 공고에 없어도 무엇으로 걸렀는지 보이게 한다.
  for (const region of draft.regions) {
    const [province, district] = region.split('|');
    const districts = byProvince.get(province) ?? new Set<string>();
    if (district) districts.add(district);
    byProvince.set(province, districts);
  }
  const provinces = [...byProvince.keys()].sort(compareProvince);
  const [active, setActive] = useState(() => draft.regions[0]?.split('|')[0] ?? provinces[0] ?? '');
  // 지역 말고 다른 조건에 맞는 공고 수
  const others = filterMapNotices(notices, { ...draft, regions: [] }, null);
  const countIn = (province: string) =>
    others.filter(({ notice }) =>
      notice.regions.some((region) => region.split('|')[0] === province),
    ).length;
  const districts = [...(byProvince.get(active) ?? [])].sort((a, b) => a.localeCompare(b, 'ko'));

  return (
    <FilterSection id={MapFilterSection.REGION} title="지역" hint="여러 곳을 고를 수 있어요">
      {provinces.length ? (
        <div className="border-hub-line grid h-64 grid-cols-[8.5rem_1fr] overflow-hidden rounded-[10px] border">
          <div className="bg-hub-row-hover overflow-y-auto overscroll-contain">
            {provinces.map((province) => {
              const picked = draft.regions.some((region) => region.split('|')[0] === province);
              return (
                <button
                  key={province}
                  type="button"
                  aria-pressed={province === active}
                  onClick={() => setActive(province)}
                  className="text-hub-muted aria-pressed:text-hub-ink focus-visible:outline-ring flex min-h-11 w-full cursor-pointer items-center justify-between gap-2 px-4 text-left text-sm font-medium focus-visible:outline-2 focus-visible:-outline-offset-2 aria-pressed:bg-white aria-pressed:font-bold"
                >
                  <span className="flex items-center gap-1.5">
                    {shortRegion(province)}
                    {picked && (
                      <>
                        <span aria-hidden="true" className="bg-hub-accent size-1.5 rounded-full" />
                        <span className="sr-only">고른 지역 있음</span>
                      </>
                    )}
                  </span>
                  <span className="text-hub-muted text-xs font-medium tabular-nums">
                    {countIn(province)}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="overflow-y-auto overscroll-contain">
            <ChoiceGrid
              columns="grid-cols-2 sm:grid-cols-3"
              flush
              options={[
                { value: active, label: `${shortRegion(active)} 전체` },
                ...districts.map((district) => ({
                  value: `${active}|${district}`,
                  label: district,
                })),
              ]}
              isPressed={(value) => draft.regions.includes(value)}
              onPress={(value) => onChange(toggleRegion(draft.regions, value))}
            />
          </div>
        </div>
      ) : (
        <p className="text-hub-muted text-sm">고를 수 있는 지역이 없어요.</p>
      )}
      {draft.regions.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="고른 지역">
          {draft.regions.map((region) => (
            <li key={region}>
              <button
                type="button"
                aria-label={`${shortRegion(region)} 빼기`}
                onClick={() => onChange(toggleRegion(draft.regions, region))}
                className="bg-hub-filter-blue-surface text-hub-filter-blue hover:bg-hub-filter-blue-hover focus-visible:outline-ring inline-flex min-h-9 cursor-pointer items-center gap-1 rounded-full px-3 text-sm font-semibold focus-visible:outline-2"
              >
                {shortRegion(region)}
                <X aria-hidden="true" className="size-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </FilterSection>
  );
}
