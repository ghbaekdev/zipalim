// 새로 게시된 상세의 숫자를 원문과 대조하고, 세 번 거절된 공고를 모아 보고한다. 게시는 막지 않는다.
import { appendFile } from 'node:fs/promises';
import path from 'node:path';

import { currentHousingDetail } from '../../entities/housing-notices/lib/currentHousingDetail.ts';
import {
  housingDocuments,
  housingDocumentVersion,
} from '../../entities/housing-notices/lib/housingDocuments.ts';
import {
  countRejections,
  HOUSING_MAX_REJECTIONS,
} from '../../entities/housing-notices/lib/selectHousingQueue.ts';
import { readDocumentText } from './document-files.mjs';
import { checkBriefNumbers, checkFactNumbers, checkTableNumbers } from './fact-numbers.mjs';
import { createPublicationClient } from './publication-client.mjs';

const directory = path.resolve(process.env.MYHOME_DATA_DIR || '.cache/myhome');
const cell = (value) => String(value).replaceAll('|', '\\|').replace(/\s+/g, ' ');
const table = (headers, rows) =>
  [headers, headers.map(() => '---'), ...rows].map((row) => `| ${row.map(cell).join(' | ')} |`);

async function read(query, label) {
  const { data, error } = await query;
  if (error) throw new Error(`${label} 조회 실패: ${error.message}`);
  return data;
}

async function checkDetail(client, notice, detail) {
  const documents = await Promise.all(
    housingDocuments(notice).map(async (document) => ({
      documentHash: document.documentHash,
      pages: (await readDocumentText(directory, notice, document)).pages,
    })),
  );
  const numbers = [
    ...checkFactNumbers(detail.facts, documents),
    ...checkTableNumbers(detail.sections, documents),
    ...(detail.brief ? checkBriefNumbers(detail.brief, documents) : []),
  ];
  // 요약의 숫자 가운데 원문에서 확인할 수 없는 것은 total과 issues에서 빼고 개수만 남긴다.
  const checkable = numbers.filter(({ status }) => status !== 'unchecked');
  const issues = checkable.filter(({ status }) => status !== 'found');
  const quality = {
    checkedAt: new Date().toISOString(),
    total: checkable.length,
    unchecked: numbers.length - checkable.length,
    issues,
  };
  // 대조하는 사이 새로 게시된 상세에 예전 결과를 붙이지 않는다.
  const { error } = await client
    .from('housing_notice_details')
    .update({ quality })
    .eq('notice_slug', notice.slug)
    .eq('organized_at', detail.organized_at);
  if (error) throw new Error(`품질 기록 실패: ${error.message}`);
  return quality;
}

async function main() {
  const client = createPublicationClient();
  const [catalog, details, published, rejections] = await Promise.all([
    read(client.from('myhome_catalog').select('snapshot').eq('id', 1).single(), '카탈로그'),
    read(
      client
        .from('housing_notice_details')
        .select(
          'notice_slug, document_version, organized_at, facts:result->facts, sections:result->sections, brief:result->brief',
        )
        .is('quality', null)
        .order('organized_at', { ascending: false })
        .limit(100),
      '상세',
    ),
    read(
      client
        .from('housing_notice_details')
        .select('notice_slug, document_version, organized_at')
        .order('organized_at', { ascending: false })
        .limit(1000),
      '게시 시각',
    ),
    read(
      client
        .from('housing_detail_submissions')
        .select('notice_slug, document_version, schema_version, submitted_at, errors')
        .eq('accepted', false)
        .order('submitted_at', { ascending: false })
        .limit(1000),
      '제출 기록',
    ),
  ]);
  const notices = new Map(catalog.snapshot.notices.map((notice) => [notice.slug, notice]));

  const checked = [];
  for (const detail of details) {
    const notice = notices.get(detail.notice_slug);
    if (!notice || !currentHousingDetail(notice, detail)) continue;
    try {
      const { total, unchecked, issues } = await checkDetail(client, notice, detail);
      const notes = issues.map(({ where, value, status, pages }) =>
        status === 'missing'
          ? `${where} ${value.toLocaleString('ko-KR')}: 원문에서 못 찾음`
          : `${where}: 근거 쪽이 아닌 ${pages.join(', ')}쪽에 있음`,
      );
      if (unchecked) notes.push(`요약의 숫자 ${unchecked}개: 원문에서 확인할 수 없음`);
      checked.push([notice.slug, `${total - issues.length}/${total}`, notes.join('; ') || '-']);
    } catch (error) {
      checked.push([notice.slug, '-', `대조 실패: ${error.message}`]);
    }
  }
  const publishedBySlug = new Map(published.map((detail) => [detail.notice_slug, detail]));
  const stuck = [...notices.values()]
    .filter(
      (notice) =>
        housingDocumentVersion(notice) !== null &&
        countRejections(
          notice,
          rejections,
          currentHousingDetail(notice, publishedBySlug.get(notice.slug)),
        ) >= HOUSING_MAX_REJECTIONS,
    )
    .map((notice) => [
      notice.slug,
      notice.title,
      rejections.find(({ notice_slug }) => notice_slug === notice.slug).errors.join('; '),
    ]);

  const report = [
    '## 공고 상세 품질',
    '',
    ...(checked.length
      ? table(['공고', '원문과 일치한 숫자', '확인할 것'], checked)
      : ['새로 게시된 상세가 없어요.']),
    '',
    '## 세 번 거절된 공고',
    '',
    ...(stuck.length ? table(['공고', '제목', '마지막 오류'], stuck) : ['없어요.']),
    '',
  ].join('\n');
  if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY, report);
  console.log(report);
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
