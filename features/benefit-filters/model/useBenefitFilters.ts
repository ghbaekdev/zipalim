import { useSearchParams } from 'next/navigation';
import { useState } from 'react';

import type { BenefitAudience, BenefitCategory } from '@/entities/benefits/model/types';

import { readBenefitFilters, writeBenefitFilters } from '../lib/benefitSearchParams';
import {
  type BenefitFilters,
  type BenefitSort,
  defaultBenefitFilters,
  type MarriageFilter,
} from './types';

/** 혜택 목록의 필터. 주소에 남겨 새로고침하거나 공유해도 유지하고, 개인 사정인 값만 이 화면에 둔다. */
export function useBenefitFilters(regions: Record<string, string[]>) {
  const params = useSearchParams();
  const [years, setYears] = useState('');
  const [age, setAge] = useState('');
  const [ownsHome, setOwnsHome] = useState(false);
  const filters: BenefitFilters = { ...readBenefitFilters(params, regions), years, age, ownsHome };

  function change(patch: Partial<BenefitFilters>) {
    const next = writeBenefitFilters(new URLSearchParams(params), { ...filters, ...patch });
    // 목록은 이미 다 받았다. router로 바꾸면 고를 때마다 서버에서 다시 받으므로 주소만 바꾼다.
    window.history.replaceState(null, '', next.size ? `?${next}` : window.location.pathname);
  }

  function toggleCategory(category: BenefitCategory, checked: boolean) {
    const categories = new Set(filters.categories);
    if (checked) categories.add(category);
    else categories.delete(category);
    change({ categories });
  }

  /** 정렬은 조건이 아니라 그대로 둔다. */
  function reset() {
    setYears('');
    setAge('');
    setOwnsHome(false);
    change({ ...defaultBenefitFilters, sort: filters.sort });
  }

  return {
    filters,
    setAudience: (audience: BenefitAudience | null) => change({ audience }),
    /** 시도를 바꾸면 시군구는 비운다. */
    changeSido: (sido: string) => change({ sido, sigungu: '' }),
    setSigungu: (sigungu: string) => change({ sigungu }),
    setStatus: (status: MarriageFilter) => change({ status }),
    setYears,
    setAge,
    setOwnsHome,
    setIncludeBroad: (includeBroad: boolean) => change({ includeBroad }),
    setHideStale: (hideStale: boolean) => change({ hideStale }),
    setSort: (sort: BenefitSort) => change({ sort }),
    toggleCategory,
    reset,
  };
}

export type BenefitFiltersState = ReturnType<typeof useBenefitFilters>;
