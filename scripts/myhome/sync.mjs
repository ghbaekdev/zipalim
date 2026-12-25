import { mkdir, rmdir } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

import { housingDocuments } from '../../entities/housing-notices/lib/housingDocuments.ts';
import {
  isCapitalArea,
  isHousingDetailTarget,
} from '../../entities/housing-notices/lib/isHousingDetailTarget.ts';
import { readPrevious } from '../applyhome/sync.mjs';
import { copyMyhomeDocuments } from './document-copies.mjs';
import { processPdf, readDocument } from './document-files.mjs';
import { createHwpConverter } from './hwp-conversion.mjs';
import { readJson, writeAtomic } from './json-files.mjs';
import { consolidateLhCorrections } from './lh-corrections.mjs';
import { fetchMyhome } from './myhome-notices.mjs';
import { syncDocument, verifiedPdf } from './official-documents.mjs';
import { privateSaleNotices } from './private-sales.mjs';
import { convertedDocumentBase } from './provider-documents.mjs';
import {
  enrichBoardNotice,
  fetchGhNotices,
  fetchLhNotices,
  fetchShNotices,
  fetchSocoNotices,
  mergeNotices,
} from './provider-notices.mjs';
import { createPublicationClient } from './publication-client.mjs';

const DAY = 86_400_000;
const notices = [
  { endpoint: 'rsdtRcritNtcList', kind: '임대', prefix: 'rent' },
  { endpoint: 'ltRsdtRcritNtcList', kind: '분양', prefix: 'sale' },
];

const koreanDate = (value) =>
  new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' }).format(new Date(value));

function shouldCheck(notice, now) {
  if (notice.pdfStatus === 'manual') return false;
  if (notice.documentFailedAt || !notice.checkedAt) return true;
  if (['failed', 'correction_pending'].includes(notice.pdfStatus)) return true;
  if (verifiedPdf(notice) && notice.pdfPageCount === undefined) return true;
  return koreanDate(notice.checkedAt) !== koreanDate(now);
}

/** 공고를 조회하는 첫날. 이번 달을 넣어 여섯 달이다. */
export function searchStart(now) {
  const [year, month] = koreanDate(now).split('-').map(Number);
  return new Date(Date.UTC(year, month - 6, 1)).toISOString().slice(0, 10);
}

/**
 * 이번 조회에서 확인한 공고이거나 조회 범위보다 오래된 공고인지. 범위 안인데 나오지 않았으면
 * 기관이 내린 공고일 수 있어 원문을 확인하지 않는다.
 */
const isListed = (notice, touched, now) =>
  touched.has(notice.slug) ||
  (notice.announceDate != null && notice.announceDate < searchStart(now));

/** 원문을 확인할 공고. 목록에 있는 상세 정리 대상 중 오늘 확인하지 않은 것이다. */
export function documentCandidates(notices, touched, now) {
  return notices
    .filter(
      (notice) =>
        isListed(notice, touched, now) &&
        isHousingDetailTarget(notice, null, now.getTime()) &&
        shouldCheck(notice, now),
    )
    .sort(
      // 수도권 밖 분양은 임대가 밀리지 않도록 뒤에 세운다.
      (a, b) =>
        Number(isCapitalArea(b)) - Number(isCapitalArea(a)) ||
        Number(b.pdfStatus === 'correction_pending') -
          Number(a.pdfStatus === 'correction_pending') ||
        Number(Boolean(a.checkedAt)) - Number(Boolean(b.checkedAt)) ||
        (a.endsOn ?? '9999').localeCompare(b.endsOn ?? '9999'),
    );
}

/** 상세 정리 대상의 기관별 원문 확보 현황과 확보하지 못한 이유 */
export function documentReport(notices, now) {
  const counts = {};
  const missing = [];
  for (const notice of notices) {
    if (!isHousingDetailTarget(notice, null, now.getTime())) continue;
    const provider = notice.officialSource ?? 'myhome';
    const count = (counts[provider] ??= { target: 0, ready: 0, linked: 0 });
    count.target++;
    if (housingDocuments(notice).length) count.ready++;
    else
      missing.push({
        slug: notice.slug,
        status: notice.pdfStatus,
        reason:
          notice.documentIssue ??
          (notice.pdfAnnexPending ? '별첨을 확보하지 못했어요.' : '공고문 PDF를 찾지 못했어요.'),
      });
    if (notice.pdfStatus === 'linked') count.linked++;
  }
  return { counts, missing };
}

export function recordDocumentFailure(notice, checkedAt, reason) {
  if (verifiedPdf(notice) || ['linked', 'correction_pending'].includes(notice.pdfStatus)) {
    notice.documentFailedAt = checkedAt;
  } else {
    Object.assign(notice, { pdfStatus: 'failed', checkedAt });
  }
  if (reason) notice.documentIssue = reason;
}

async function updateBoardSchedules(ordered, touched, today, now) {
  for (const source of ['sh', 'gh']) {
    const candidates = ordered
      .filter(
        (notice) =>
          notice.officialSource === source &&
          touched.has(notice.slug) &&
          notice.pdfStatus !== 'cancelled' &&
          (!notice.endsOn || notice.endsOn >= today || !notice.scheduleCheckedAt) &&
          (!notice.scheduleCheckedAt || now - Date.parse(notice.scheduleCheckedAt) >= 7 * DAY),
      )
      .sort((a, b) => (a.scheduleCheckedAt ?? '').localeCompare(b.scheduleCheckedAt ?? ''))
      .slice(0, 12);
    for (let offset = 0; offset < candidates.length; offset += 3) {
      await Promise.all(
        candidates.slice(offset, offset + 3).map(async (notice) => {
          try {
            const enriched = await enrichBoardNotice(notice);
            Object.assign(notice, enriched, { scheduleCheckedAt: now.toISOString() });
          } catch (error) {
            console.warn(`${notice.slug} 접수 일정 확인 실패: ${error.message}`);
          }
        }),
      );
    }
  }
}

/** Muse 대기 목록과 같은 기준으로 정리 여부를 판단하는 데 쓰는 열 */
async function readDetailVersions(client) {
  const { data, error } = await client
    .from('housing_notice_details')
    .select(
      'notice_slug, document_version, schema_version, organized_at, tenure, first_location:result->locations->0, unresolved:result->unresolved, brief_lead:result->brief->lead, facts:result->facts',
    )
    .order('organized_at', { ascending: false })
    .limit(1000);
  if (error) throw new Error(`상세 조회 실패: ${error.message}`);
  return data;
}

export async function sync(directory, parseLimit, publish, selected) {
  const configured = process.env.DATA_GO_KR_SERVICE_KEY?.trim();
  if (!configured) throw new Error('DATA_GO_KR_SERVICE_KEY가 필요합니다.');
  const key = decodeURIComponent(configured);
  const now = new Date();
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' }).format(now);
  const from = searchStart(now);
  const startMonth = from.slice(0, 7).replace('-', '');
  const endMonth = today.slice(0, 7).replace('-', '');
  const catalogPath = path.join(directory, 'catalog.json');
  const local = await readJson(catalogPath, null);
  let client;
  let published;
  let publicationRevision = null;
  if (publish) {
    client = createPublicationClient();
    const { data, error } = await client
      .from('myhome_catalog')
      .select('snapshot,write_revision')
      .eq('id', 1)
      .maybeSingle();
    if (error) throw new Error(`마이홈 게시 목록 조회 실패: ${error.message}`);
    published = data?.snapshot;
    publicationRevision = data?.write_revision ?? null;
  }
  const [myhome, providers] = await Promise.all([
    Promise.all(notices.map((kind) => fetchMyhome(kind, startMonth, endMonth, key))),
    Promise.allSettled([
      fetchShNotices(from),
      fetchGhNotices(from),
      fetchLhNotices(key, from, today),
      fetchSocoNotices(from),
    ]),
  ]);
  const official = providers.flatMap((result, index) => {
    const provider = ['SH', 'GH', 'LH', '청년안심주택'][index];
    if (result.status === 'fulfilled') {
      console.log(`${provider} 공고 ${result.value.length}건 조회`);
      return result.value;
    }
    console.warn(`${provider} 공고 조회 실패: ${result.reason.message}`);
    return [];
  });
  // 분양 목록은 이 수집 뒤에 갱신하므로 지난 목록을 쓴다. 읽지 못해도 다른 공고는 수집한다.
  try {
    const sales = await readPrevious(directory, client);
    official.push(...privateSaleNotices(sales, today, process.env.APPLYHOME_NOTICES));
  } catch (error) {
    console.warn(`청약홈 민영 분양 조회 실패: ${error.message}`);
  }
  const fetched = myhome.flat();
  const catalog = new Map();
  const previous = [local, published].filter(Boolean);
  for (const snapshot of previous) {
    for (const notice of snapshot.notices) catalog.set(notice.slug, notice);
  }
  const { notices: merged, touched } = mergeNotices([...catalog.values()], fetched, official);
  const ordered = merged.sort(
    (a, b) =>
      (b.announceDate ?? '').localeCompare(a.announceDate ?? '') || a.slug.localeCompare(b.slug),
  );
  await consolidateLhCorrections(ordered, touched);
  const checkedAt = now.toISOString();
  const readModel = () => ({
    fetchedAt: checkedAt,
    notices: ordered,
  });
  const publishCatalog = async () => {
    if (!client) return;
    const { data, error } = await client.rpc('replace_myhome_catalog', {
      expected_revision: publicationRevision,
      next_snapshot: readModel(),
    });
    if (error) throw new Error(`Supabase 게시 실패: ${error.message}`);
    if (!data)
      throw new Error('다른 작업이 카탈로그를 갱신했어요. 최신 목록으로 다시 실행해 주세요.');
    publicationRevision = data;
  };
  const uploadPdf = async (file, bytes) => {
    const { error } = await client.storage
      .from('housing-documents')
      .upload(file, bytes, { contentType: 'application/pdf', upsert: true });
    if (error) throw new Error(`PDF 저장 실패: ${error.message}`);
  };
  // 변환본은 게시할 때만 Storage에 올릴 수 있다. 로컬 실행은 HWP 공고를 그대로 둔다.
  const convertHwp =
    client &&
    createHwpConverter({
      base: convertedDocumentBase(),
      directory,
      parse: async (bytes) => (await processPdf(directory, bytes, readDocument)).result,
      upload: uploadPdf,
    });
  const changed = (notice) =>
    catalog.get(notice.slug)?.documentRevision !== notice.documentRevision ||
    (notice.pdfStatus === 'cancelled' && catalog.get(notice.slug)?.pdfStatus !== 'cancelled');
  const changes = ordered.filter(changed).length;
  if (changes) await publishCatalog();
  const candidates = selected.length
    ? ordered.filter((notice) => selected.includes(notice.slug) && isListed(notice, touched, now))
    : documentCandidates(ordered, touched, now);
  const missing = selected.filter((slug) => !candidates.some((notice) => notice.slug === slug));
  if (missing.length) throw new Error(`동기화 대상 공고를 찾을 수 없습니다: ${missing.join(', ')}`);
  if (!selected.length) await updateBoardSchedules(ordered, touched, today, now);

  let failures = 0;
  for (const notice of candidates.slice(0, parseLimit)) {
    let result;
    try {
      result = await syncDocument(
        notice,
        directory,
        async (pending) => {
          Object.assign(notice, pending);
          await publishCatalog();
        },
        convertHwp,
      );
    } catch (error) {
      recordDocumentFailure(notice, checkedAt, error.message);
      failures++;
      console.warn(`${notice.slug}: ${error.message}`);
      continue;
    }
    if (
      verifiedPdf(notice) &&
      notice.documentRevision === result.documentRevision &&
      ['unavailable', 'correction_pending'].includes(result.pdfStatus)
    ) {
      recordDocumentFailure(notice, checkedAt);
      failures++;
    } else {
      const newRevision =
        result.documentRevision && result.documentRevision !== notice.documentRevision;
      Object.assign(notice, result, { checkedAt, documentFailedAt: undefined });
      if (newRevision || result.pdfStatus === 'cancelled') await publishCatalog();
    }
  }
  if (client) {
    try {
      const { copied, failed } = await copyMyhomeDocuments(ordered, {
        base: convertedDocumentBase(),
        directory,
        now,
        readDetails: () => readDetailVersions(client),
        upload: uploadPdf,
      });
      if (copied || failed) console.log(`마이홈 원문 사본 ${copied}건 저장 · 실패 ${failed}건`);
    } catch (error) {
      console.warn(`마이홈 원문 사본을 만들지 못했어요: ${error.message}`);
    }
  }
  const snapshot = { fetchedAt: checkedAt, notices: ordered };
  await publishCatalog();
  await writeAtomic(catalogPath, JSON.stringify(snapshot));
  console.log(
    `마이홈 ${fetched.length}건 조회 · 기관 공고 ${official.length}건 조회 · 저장 ${ordered.length}건 · 신규 ${ordered.filter(({ slug }) => !catalog.has(slug)).length}건 · 정정·취소 ${changes}건 · PDF 확인 ${Math.min(candidates.length, parseLimit)}건 · 수집 실패 ${failures}건`,
  );
  const { counts, missing: withoutDocuments } = documentReport(ordered, now);
  console.table(counts);
  if (withoutDocuments.length) console.table(withoutDocuments);
}

async function main() {
  const directory = path.resolve(process.env.MYHOME_DATA_DIR || '.cache/myhome');
  const limit = Number(process.env.MYHOME_PARSE_LIMIT ?? '10');
  if (!Number.isSafeInteger(limit) || limit < 0)
    throw new Error('MYHOME_PARSE_LIMIT는 0 이상의 정수여야 합니다.');
  const lock = path.join(directory, 'sync.lock');
  await mkdir(directory, { recursive: true, mode: 0o700 });
  try {
    await mkdir(lock);
  } catch (error) {
    if (error.code === 'EEXIST')
      throw new Error('마이홈 동기화가 실행 중입니다. 중단된 작업이라면 sync.lock을 확인하세요.');
    throw error;
  }
  try {
    const selected = process.argv
      .slice(2)
      .filter((argument) => argument.startsWith('--notice='))
      .map((argument) => argument.slice('--notice='.length));
    await sync(directory, limit, process.argv.includes('--publish'), selected);
  } finally {
    await rmdir(lock);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
