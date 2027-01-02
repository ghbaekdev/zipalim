import { cacheLife, cacheTag } from 'next/cache';
import 'server-only';

import { gov24Get } from '@/shared/lib/api/gov24Client';

import { toNewlywedServicesResult } from '../lib/toNewlywedServicesResult';
import { GOV24_SERVICES_CACHE_TAG } from '../model/cacheTags';
import type { Gov24Service, NewlywedServicesResult } from '../model/types';

const PER_PAGE = 1000;
const CONCURRENCY = 4;

/**
 * 신혼 키워드가 걸린 보조금24 서비스. 누구나 부를 수 있는 주소가 쓰므로, 몇 번을 불러도
 * 공공 API는 한 시간에 한 번꼴로만 부르게 모든 서버가 결과를 나눠 쓴다.
 */
export async function getNewlywedServices(): Promise<NewlywedServicesResult> {
  'use cache';
  cacheLife('hours');
  cacheTag(GOV24_SERVICES_CACHE_TAG);
  return readSharedServices();
}

/** 전체 목록(약 1만 건)은 한 항목 한도 2MB를 넘어, 걸러 낸 결과만 담는다. */
async function readSharedServices(): Promise<NewlywedServicesResult> {
  'use cache: remote';
  cacheLife('hours');
  cacheTag(GOV24_SERVICES_CACHE_TAG);

  const first = await gov24Get<Gov24Service>('serviceList', { page: 1, perPage: PER_PAGE });
  const pages = Math.ceil(first.totalCount / PER_PAGE);
  const services = [...first.data];

  const rest = Array.from({ length: Math.max(0, pages - 1) }, (_, i) => i + 2);
  for (let i = 0; i < rest.length; i += CONCURRENCY) {
    const batch = await Promise.all(
      rest
        .slice(i, i + CONCURRENCY)
        .map((page) => gov24Get<Gov24Service>('serviceList', { page, perPage: PER_PAGE })),
    );
    for (const p of batch) services.push(...p.data);
  }

  return toNewlywedServicesResult({
    fetchedAt: new Date().toISOString(),
    totalCount: first.totalCount,
    services,
  });
}
