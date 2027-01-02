'use client';

import Link from 'next/link';
import { useEffect } from 'react';

import BenefitRow from '@/widgets/benefit-results/ui/BenefitRow';

import { countLocalBenefits, filterBenefits } from '@/features/benefit-filters/lib/filterBenefits';
import { useBenefitFilters } from '@/features/benefit-filters/model/useBenefitFilters';
import BenefitFilterPanel from '@/features/benefit-filters/ui/BenefitFilterPanel';

import type { BenefitSummary } from '@/entities/benefits/model/types';

import SearchForm from '@/shared/ui/SearchForm';
import SectionCard from '@/shared/ui/SectionCard';

type Props = {
  query?: string;
  benefits: BenefitSummary[];
  regions: Record<string, string[]>;
};

/** `/benefits`의 검색·필터·결과 목록 */
export default function BenefitsCatalog({ benefits, regions, query = '' }: Props) {
  const state = useBenefitFilters();

  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (id.startsWith('benefit-')) document.getElementById(id)?.scrollIntoView();
  }, []);

  const { sido, sigungu } = state.filters;
  const localCount = countLocalBenefits(benefits);
  const selectedLocal = sigungu ? (localCount[`${sido}|${sigungu}`] ?? 0) : null;
  const { shown, counts, categoryOptions } = filterBenefits(benefits, state.filters, query);

  return (
    // 좁은 화면은 검색과 필터를 카드 하나에 담고, 넓은 화면은 검색·필터·목록을 카드 셋으로 나눈다.
    <div className="grid min-w-0 items-start gap-3 sm:gap-4 lg:grid-cols-[18.5rem_minmax(0,1fr)]">
      <div className="max-lg:hub-card grid gap-4 max-lg:p-4 sm:max-lg:px-8 sm:max-lg:py-6 lg:contents">
        <SearchForm
          appearance="soft"
          destinations={[
            { href: '/benefits', title: '혜택명 또는 지역 검색', label: '혜택명 또는 지역 검색' },
          ]}
          query={query}
          className="lg:hub-card lg:col-span-2 lg:px-6 lg:py-5"
        />
        <div className="lg:hub-card grid min-w-0 gap-4 lg:p-6">
          <BenefitFilterPanel
            {...state}
            regions={regions}
            localCount={localCount}
            counts={counts}
            categoryOptions={categoryOptions}
          />
        </div>
      </div>
      <SectionCard id="benefits-results" title="혜택 목록" count={shown.length} unit="건">
        {selectedLocal === 0 && (
          <p className="text-hub-warning mb-3 text-sm sm:px-5">
            {sigungu}가 보조금24에 등록한 청년·신혼부부 대상 자체 사업이 없습니다. 전국·{sido} 단위
            혜택만 보여 드려요. 시·구청 홈페이지에 따로 공고된 사업이 있을 수 있습니다.
          </p>
        )}
        <ul className="hub-results empty:hidden">
          {shown.map((benefit) => (
            <BenefitRow
              key={benefit.service_id}
              benefit={benefit}
              audience={state.filters.audience}
            />
          ))}
        </ul>
        {shown.length === 0 && (
          <div
            className="text-hub-muted grid justify-items-center gap-2 px-4 py-12 text-center text-sm"
            role="status"
          >
            <p className="text-hub-ink font-semibold">조건에 맞는 혜택이 없습니다.</p>
            <p>검색어를 줄이거나 지역과 지원 분야를 바꿔보세요.</p>
          </div>
        )}
        <div className="border-hub-canvas flex flex-wrap items-center gap-x-3 border-t py-2 text-[0.9375rem] sm:mx-5">
          <p className="text-hub-muted">찾는 혜택이 없나요?</p>
          <Link
            href="/benefits/raw"
            className="text-hub-blue-ink inline-flex min-h-11 items-center font-bold hover:underline"
          >
            보조금24 원본에서 찾기
          </Link>
        </div>
      </SectionCard>
    </div>
  );
}
