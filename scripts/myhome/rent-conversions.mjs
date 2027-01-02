#!/usr/bin/env node
// 이미 게시된 공고 상세에 보증금·월세 전환 조건을 채운다. 값은 rent-conversions.json에 공고문과 대조해 적는다.
//   node --env-file=.env.local scripts/myhome/rent-conversions.mjs                          표만 출력(읽기 전용)
//   node --env-file=.env.local scripts/myhome/rent-conversions.mjs --apply --backup <경로>  운영 DB에 쓴다
//   --slug <공고>를 붙이면 그 공고만 다룬다.
import { readFile, writeFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';

import { checkHousingDetail } from '../../entities/housing-notices/lib/checkHousingDetail.ts';
import {
  housingDocuments,
  housingDocumentVersion,
} from '../../entities/housing-notices/lib/housingDocuments.ts';
import { revalidateCache } from '../revalidate-cache.mjs';
import { createPublicationClient } from './publication-client.mjs';

/** 게시된 결과에 전환 조건과 주택형별 한도를 더한 새 결과. 원본은 바꾸지 않는다. */
export function applyConversion(result, { conversion, unitLimits }) {
  const next = structuredClone(result);
  next.facts.conversion = conversion;
  for (const { place, supplyType, houseType, depositKrw, ...limits } of unitLimits) {
    const units = next.locations
      .filter(({ name }) => name === place)
      .flatMap(({ units }) => units)
      .filter(
        (unit) =>
          unit.supplyType === supplyType &&
          unit.houseType === houseType &&
          unit.depositKrw === depositKrw,
      );
    if (units.length === 0)
      throw new Error(`맞는 주택형이 없어요: ${place} ${supplyType} ${houseType} ${depositKrw}`);
    for (const unit of units) Object.assign(unit, limits);
  }
  return next;
}

/** 쓸 수 있으면 next를, 아니면 이유를 돌려준다. */
function prepare(entry, notice, row) {
  if (!notice || !row) return { reason: '목록이나 게시된 상세에 없어요' };
  if (row.document_version !== entry.documentVersion) return { reason: '상세의 원문이 바뀌었어요' };
  if (housingDocumentVersion(notice) !== entry.documentVersion)
    return { reason: '공고 원문이 정정됐어요' };
  try {
    const next = applyConversion(row.result, entry);
    const { errors } = checkHousingDetail(
      next,
      {
        slug: notice.slug,
        announceDate: notice.announceDate,
        documents: housingDocuments(notice),
      },
      { alreadyPublished: true },
    );
    return errors.length ? { reason: errors.join(' / ') } : { next };
  } catch (error) {
    return { reason: error.message };
  }
}

const describe = (direction, shareKey) =>
  direction ? `연 ${direction.ratePercent}% (한도 ${direction[shareKey] ?? '표'})` : '-';

async function main() {
  const { values } = parseArgs({
    options: {
      apply: { type: 'boolean', default: false },
      backup: { type: 'string' },
      slug: { type: 'string' },
    },
  });
  if (values.apply && !values.backup) throw new Error('--apply에는 --backup <경로>가 필요해요.');

  const all = JSON.parse(await readFile(new URL('rent-conversions.json', import.meta.url)));
  const entries = values.slug ? all.filter(({ slug }) => slug === values.slug) : all;
  if (!entries.length) throw new Error(`적어 둔 전환 조건이 없어요: ${values.slug}`);
  const client = createPublicationClient();
  const slugs = entries.map(({ slug }) => slug);
  const [catalog, details] = await Promise.all([
    client.from('myhome_catalog').select('snapshot').eq('id', 1).single(),
    client
      .from('housing_notice_details')
      .select('notice_slug, document_version, organized_at, result')
      .in('notice_slug', slugs),
  ]);
  if (catalog.error) throw new Error(`카탈로그 조회 실패: ${catalog.error.message}`);
  if (details.error) throw new Error(`상세 조회 실패: ${details.error.message}`);

  const rows = entries.map((entry) => {
    const row = details.data.find(({ notice_slug }) => notice_slug === entry.slug);
    const notice = catalog.data.snapshot.notices.find(({ slug }) => slug === entry.slug);
    return { entry, row, ...prepare(entry, notice, row) };
  });
  console.table(
    rows.map(({ entry: { slug, conversion, unitLimits }, reason }) => ({
      공고: slug,
      전환: conversion.allowed ? '가능' : '불가',
      증액: describe(conversion.increase, 'maxRentShare'),
      감액: describe(conversion.decrease, 'maxDepositShare'),
      단위: conversion.stepKrw ?? '-',
      '표 한도': unitLimits.length,
      안내: conversion.notes.join(' / '),
      상태: reason ?? '쓸 수 있음',
    })),
  );
  if (!values.apply) return console.log('읽기만 했어요. 쓰려면 --apply --backup <경로>');

  const writable = rows.filter(({ next }) => next);
  // 이미 있는 백업을 덮어쓰지 않는다.
  await writeFile(values.backup, JSON.stringify(writable.map(({ row }) => row)), { flag: 'wx' });
  for (const { row, next } of writable) {
    // 조회한 뒤 다시 정리된 상세는 덮어쓰지 않는다.
    const { data, error } = await client
      .from('housing_notice_details')
      .update({ result: next })
      .eq('notice_slug', row.notice_slug)
      .eq('document_version', row.document_version)
      .eq('organized_at', row.organized_at)
      .select('notice_slug');
    if (error) throw new Error(`${row.notice_slug} 저장 실패: ${error.message}`);
    console.log(row.notice_slug, data.length ? '저장했어요' : '그사이 바뀌어 건너뛰었어요');
  }
  await revalidateCache(['housing-details', 'housing-detail-bodies']);
}

if (import.meta.url === `file://${process.argv[1]}`) await main();
