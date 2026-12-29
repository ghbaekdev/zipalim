import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import 'server-only';

import { gov24Get } from '@/shared/lib/api/gov24Client';

import { isFreshSnapshot } from '../lib/isFreshSnapshot';
import type { Gov24Service, ServiceSnapshot } from '../model/types';

const PER_PAGE = 1000;
const CONCURRENCY = 4;
const CACHE_FILE = path.join(process.cwd(), '.cache', 'gov24-services.json');

let memo: ServiceSnapshot | null = null;
/** 받는 중인 요청. 동시에 온 요청은 새로 부르지 않고 같은 결과를 기다린다. */
let loading: Promise<ServiceSnapshot> | null = null;

/**
 * 전체 서비스 목록(약 1만 건)을 받아 메모리와 .cache에 저장한다. refresh=false면 저장한 것을 쓴다.
 * refresh여도 받은 지 얼마 안 됐으면 저장한 것을 쓴다.
 * 운영(Vercel)은 파일을 쓸 수 없어 메모리에만 남는다.
 */
export async function loadAllServices(refresh = false): Promise<ServiceSnapshot> {
  memo ??= await readSavedServices();
  if (memo && (!refresh || isFreshSnapshot(memo, Date.now()))) return memo;
  loading ??= fetchAllServices().finally(() => {
    loading = null;
  });
  return loading;
}

async function readSavedServices() {
  try {
    return JSON.parse(await readFile(CACHE_FILE, 'utf8')) as ServiceSnapshot;
  } catch {
    return null;
  }
}

async function fetchAllServices(): Promise<ServiceSnapshot> {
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

  memo = { fetchedAt: new Date().toISOString(), totalCount: first.totalCount, services };
  try {
    await mkdir(path.dirname(CACHE_FILE), { recursive: true });
    await writeFile(CACHE_FILE, JSON.stringify(memo));
  } catch {
    // 저장하지 못해도 받은 목록은 돌려준다
  }
  return memo;
}
