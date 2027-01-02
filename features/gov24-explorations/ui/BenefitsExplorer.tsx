'use client';

import { ArrowLeft, ChevronDown, RefreshCw } from 'lucide-react';
import Link from 'next/link';
import { useId, useState } from 'react';

import {
  DETAIL_FIELDS,
  HIGHLIGHT_PATTERN,
  NOISY_KEYWORD,
} from '@/entities/gov24-services/model/constants';
import type {
  NewlywedServiceItem,
  NewlywedServicesResult,
  ServiceDetailResult,
} from '@/entities/gov24-services/model/types';

import Button from '@/shared/ui/Button';
import CatalogSearch from '@/shared/ui/CatalogSearch';
import LoadError from '@/shared/ui/LoadError';
import LoadingSkeleton from '@/shared/ui/LoadingSkeleton';
import PageHeading from '@/shared/ui/PageHeading';
import SectionCard from '@/shared/ui/SectionCard';
import Select, { SelectItem } from '@/shared/ui/Select';

import { useGov24Request } from '../model/useGov24Request';

const LIST_URL = '/api/gov24/newlywed';

export default function BenefitsExplorer() {
  const { data, error, loading, retry } = useGov24Request<NewlywedServicesResult>(LIST_URL);
  const [keywordOverrides, setKeywordOverrides] = useState<Record<string, boolean>>({});
  const [orgType, setOrgType] = useState('');
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState<string | null>(null);

  const activeKeywords = new Set(
    data?.keywords.filter((keyword) => keywordOverrides[keyword] ?? keyword !== NOISY_KEYWORD),
  );
  const q = query.trim();
  const filtered =
    data?.items.filter(
      (item) =>
        item.keywords.some((keyword) => activeKeywords.has(keyword)) &&
        (!orgType || item.orgType === orgType) &&
        (!q || `${item.name} ${item.org} ${item.target}`.includes(q)),
    ) ?? [];
  const updatedOn =
    data &&
    new Date(data.fetchedAt).toLocaleDateString('ko-KR', {
      month: 'long',
      day: 'numeric',
      timeZone: 'Asia/Seoul',
    });

  return (
    <main className="hub-page">
      <div className="hub-container hub-page-content sm:pt-6">
        <Link
          href="/benefits"
          className="text-hub-muted mb-1 inline-flex min-h-11 items-center gap-1.5 px-1 text-[0.9375rem] font-semibold hover:underline"
        >
          <ArrowLeft size={16} aria-hidden="true" /> 지원 혜택
        </Link>
        <PageHeading title="보조금24에서 더 찾기">
          <Button
            onClick={retry}
            disabled={loading}
            className="hover:bg-hub-card-hover inline-flex min-h-11.5 cursor-pointer items-center gap-2 rounded-xl bg-white px-4 text-[0.9375rem] font-semibold disabled:cursor-wait disabled:opacity-75"
          >
            <RefreshCw
              size={16}
              aria-hidden="true"
              className={loading ? 'motion-safe:animate-spin' : undefined}
            />
            {loading ? (data ? '목록 갱신 중…' : '목록 불러오는 중…') : '다시 불러오기'}
          </Button>
        </PageHeading>

        {error && (
          <div className="mb-3 sm:mb-4">
            <LoadError
              message={
                data
                  ? '목록을 새로 받지 못했어요. 마지막으로 받은 결과를 표시하고 있어요.'
                  : '서비스 목록을 불러오지 못했어요.'
              }
              onRetry={retry}
            />
          </div>
        )}

        {loading && !data && (
          <LoadingSkeleton label="보조금24 서비스 목록을 불러오는 중이에요." variant="catalog" />
        )}

        {data && (
          <div className="hub-catalog">
            <p role="status" className="sr-only">
              {loading
                ? '서비스 목록을 갱신하는 중이에요.'
                : !error
                  ? `검색 결과 ${filtered.length}건`
                  : ''}
            </p>
            <section
              aria-label="보조금24 서비스 검색"
              className="hub-card grid gap-3 p-4 sm:gap-4 sm:px-8 sm:py-6"
            >
              <CatalogSearch
                label="서비스명·기관·대상 검색"
                value={query}
                onValueChange={setQuery}
                placeholder="서비스명·기관·대상 검색 (예: 서울, 전세)"
              />
              <div className="flex flex-wrap items-center gap-2">
                {data.stats.byKeyword.map(([k, n]) => {
                  const on = activeKeywords.has(k);
                  return (
                    <Button
                      key={k}
                      aria-pressed={on}
                      onClick={() => setKeywordOverrides((current) => ({ ...current, [k]: !on }))}
                      className={`min-h-11 cursor-pointer rounded-[0.625rem] px-3.5 py-1 text-sm font-semibold ${
                        on
                          ? 'bg-hub-filter-blue-surface text-hub-blue-ink hover:bg-hub-filter-blue-hover'
                          : 'bg-hub-filter-surface text-hub-muted hover:bg-hub-filter-hover'
                      }`}
                    >
                      {k} <span className="font-medium tabular-nums opacity-80">{n}</span>
                    </Button>
                  );
                })}
                <Select
                  className="w-fit max-w-full"
                  aria-label="기관 종류"
                  appearance="filter"
                  highlighted={Boolean(orgType)}
                  value={orgType}
                  onValueChange={setOrgType}
                >
                  <SelectItem value="">기관 종류 전체</SelectItem>
                  {data.stats.byOrgType
                    .filter(([k]) => k !== '(없음)')
                    .map(([k]) => (
                      <SelectItem key={k} value={k}>
                        {k}
                      </SelectItem>
                    ))}
                </Select>
              </div>
            </section>

            <SectionCard
              id="raw-results"
              title="서비스 목록"
              count={filtered.length}
              unit="건"
              action={
                <p className="text-hub-subtle text-right text-[0.8125rem] sm:text-sm">
                  {updatedOn} 기준 · 조회수 순
                </p>
              }
            >
              <ul className="hub-results">
                {filtered.slice(0, 300).map((i) => (
                  <ServiceRow
                    key={i.id}
                    item={i}
                    open={open === i.id}
                    onToggle={() => setOpen(open === i.id ? null : i.id)}
                  />
                ))}
                {filtered.length === 0 && (
                  <li className="flex flex-wrap items-center justify-between gap-3 py-4 sm:px-5">
                    <p className="text-hub-muted text-sm">조건에 맞는 서비스가 없습니다.</p>
                    <Button
                      type="button"
                      variant="reset"
                      onClick={() => {
                        setKeywordOverrides({});
                        setOrgType('');
                        setQuery('');
                      }}
                    >
                      조건 초기화
                    </Button>
                  </li>
                )}
              </ul>
              {filtered.length > 300 && (
                <p className="text-hub-subtle py-3 text-sm sm:px-5">상위 300건만 표시합니다.</p>
              )}
            </SectionCard>
          </div>
        )}
      </div>
    </main>
  );
}

function ServiceRow({
  item: i,
  open,
  onToggle,
}: {
  item: NewlywedServiceItem;
  open: boolean;
  onToggle: () => void;
}) {
  const panelId = useId();
  return (
    <li>
      <Button
        className="group hub-row grid min-h-11 w-full cursor-pointer grid-cols-[minmax(0,1fr)_auto] items-start gap-x-3 gap-y-2 py-4 text-left focus-visible:-outline-offset-2"
        onClick={onToggle}
        aria-expanded={open}
        aria-controls={panelId}
      >
        <span className="grid min-w-0 gap-1">
          <strong className="hub-result-title">{i.name}</strong>
          <span className="text-hub-muted text-sm">
            {[i.org, i.orgType, i.field, i.supportType].filter(Boolean).join(' · ')}
          </span>
          {i.keywords.length > 0 && (
            <span className="text-hub-muted text-sm">관련 단어 {i.keywords.join(' · ')}</span>
          )}
        </span>
        <ChevronDown
          size={18}
          aria-hidden="true"
          className="text-hub-muted mt-1 group-aria-expanded:rotate-180 motion-safe:transition-transform"
        />
        <span className="text-hub-muted col-start-1 grid gap-1 text-sm leading-relaxed">
          {i.hits.slice(0, 2).map((h, idx) => (
            <span key={idx}>
              <span className="text-hub-ink mr-2 font-medium">{h.field}</span>
              <Highlight text={h.snippet} />
            </span>
          ))}
        </span>
      </Button>
      <div id={panelId} hidden={!open} className="sm:px-5">
        {open && <ServiceDetail id={i.id} url={i.url} />}
      </div>
    </li>
  );
}

function Highlight({ text }: { text: string }) {
  return (
    <>
      {text.split(HIGHLIGHT_PATTERN).map((part, i) =>
        i % 2 === 1 ? (
          <mark key={i} className="text-hub-ink bg-transparent font-semibold">
            {part}
          </mark>
        ) : (
          part
        ),
      )}
    </>
  );
}

function ServiceDetail({ id, url }: { id: string; url: string }) {
  const {
    data: d,
    error,
    retry,
  } = useGov24Request<ServiceDetailResult>(`/api/gov24/service/${encodeURIComponent(id)}`);

  if (error)
    return (
      <div className="mt-3">
        <LoadError message="서비스 상세를 불러오지 못했어요." onRetry={retry} />
      </div>
    );
  if (!d) return <LoadingSkeleton className="mt-3" label="서비스 상세를 불러오는 중이에요." />;

  const { conditions } = d;
  const conditionLabels = [
    conditions.ageFrom != null || conditions.ageTo != null
      ? `연령 ${conditions.ageFrom ?? ''}~${conditions.ageTo ?? ''}`
      : null,
    ...conditions.flags.map(({ label }) => label),
  ].filter(Boolean);
  return (
    <div className="max-w-3xl space-y-4 pb-6 text-sm leading-relaxed">
      <div>
        <p className="font-semibold">지원 조건</p>
        <p className="text-hub-muted">{conditionLabels.join(' · ') || '표시된 조건 없음'}</p>
      </div>
      {d.detail &&
        DETAIL_FIELDS.filter((f) => d.detail?.[f]).map((f) => (
          <div key={f}>
            <div className="font-semibold">{f}</div>
            <p className="text-hub-muted whitespace-pre-line">
              <Highlight text={d.detail![f]} />
            </p>
          </div>
        ))}
      {url && (
        <a
          href={url}
          target="_blank"
          rel="noreferrer"
          className="text-hub-blue-ink inline-flex min-h-11 items-center font-bold hover:underline"
        >
          보조금24에서 보기
        </a>
      )}
    </div>
  );
}
