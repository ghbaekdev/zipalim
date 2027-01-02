import assert from 'node:assert/strict';
import test from 'node:test';

import { housingDocumentVersion } from '../../housing-notices/lib/housingDocuments.ts';
import { ApplicationStatus } from '../../housing-notices/model/applicationStatus.ts';
import { MyhomePdfStatus } from '../../housing-notices/model/myhomeCatalog.ts';
import { SaleStatus } from '../../sale-notices/model/types.ts';
import { SavedNoticeCorrection, SavedNoticeStatus } from '../model/savedNoticeRow.ts';
import { toSavedNoticeRows } from './toSavedNoticeRows.ts';

const NOW = Date.parse('2026-12-13T12:00:00+09:00');

const item = (slug, over = {}) => ({
  slug,
  title: `현재 ${slug}`,
  regions: ['서울특별시|서초구'],
  pdfStatus: MyhomePdfStatus.PARSED,
  startsOn: '2026-12-01',
  endsOn: '2026-12-31',
  ...over,
});
const saved = (slug, over = {}) => ({
  notice_slug: slug,
  title: `저장 ${slug}`,
  kind: '임대',
  location: '저장 지역',
  ...over,
});

test('matches a saved notice to the current one and reads its status', () => {
  const [row] = toSavedNoticeRows([saved('a')], { notices: [item('a')] }, [], NOW);
  assert.equal(row.title, '현재 a');
  assert.equal(row.location, '서울특별시|서초구');
  assert.equal(row.status, ApplicationStatus.OPEN);
  assert.equal(row.correction, undefined);
  assert.equal(row.changed, false);
  assert.equal(row.detailHref, '/housing/a');
});

test('merges aliases of one recruitment and keeps the first official url found', () => {
  const notices = [item('old', { duplicateOf: 'new' }), item('new', { recruitmentId: 'r1' })];
  const rows = toSavedNoticeRows(
    [saved('old'), saved('new', { official_url: 'https://x' })],
    { notices },
    [],
    NOW,
  );
  assert.equal(rows.length, 1);
  assert.equal(rows[0].notice_slug, 'new');
  assert.equal(rows[0].official_url, 'https://x');
});

test('a closed correction says both that it closed and that it was corrected', () => {
  const closed = item('a', {
    pdfStatus: MyhomePdfStatus.CORRECTION_PENDING,
    documentRevision: 'lh:2',
    endsOn: '2000-01-01',
    checkedAt: '2000-01-02T00:00:00.000Z',
  });
  const [row] = toSavedNoticeRows([saved('a')], { notices: [closed] }, [], NOW);
  assert.equal(row.status, ApplicationStatus.CLOSED);
  assert.equal(row.correction, SavedNoticeCorrection.CORRECTED);
});

test('cancelled, correcting, unverified and unknown notices', () => {
  const cancelled = toSavedNoticeRows(
    [saved('a')],
    { notices: [item('a', { pdfStatus: MyhomePdfStatus.CANCELLED })] },
    [],
    NOW,
  )[0];
  assert.equal(cancelled.status, SavedNoticeStatus.CANCELLED);

  const correcting = toSavedNoticeRows(
    [saved('a')],
    { notices: [item('a', { pdfStatus: MyhomePdfStatus.CORRECTION_PENDING })] },
    [],
    NOW,
  )[0];
  assert.equal(correcting.status, SavedNoticeStatus.NEEDS_CHECK);
  assert.equal(correcting.correction, SavedNoticeCorrection.PENDING);

  const revised = toSavedNoticeRows(
    [saved('a')],
    { notices: [item('a', { documentRevision: 'r2' })] },
    [],
    NOW,
  )[0];
  assert.equal(revised.correction, SavedNoticeCorrection.CORRECTED);

  const unverified = toSavedNoticeRows(
    [saved('a')],
    { notices: [item('a')], verificationUnavailable: true },
    [],
    NOW,
  )[0];
  assert.equal(unverified.status, SavedNoticeStatus.NEEDS_CHECK);
  assert.equal(unverified.detailHref, '/housing/a');

  const unknown = toSavedNoticeRows([saved('gone')], undefined, [], NOW)[0];
  assert.equal(unknown.title, '저장 gone');
  assert.equal(unknown.location, '저장 지역');
  assert.equal(unknown.status, SavedNoticeStatus.NEEDS_CHECK);
  assert.equal(unknown.detailHref, undefined);
});

const now = Date.parse('2026-12-15T12:00:00+09:00');
const savedSale = {
  notice_slug: 'applyhome-100',
  title: '저장할 때 제목',
  kind: '분양',
  location: '서울 서초구',
};
const sale = {
  id: '100',
  title: '서초 롯데캐슬 아트팰리스',
  kind: '민영',
  location: '서울 서초구 서초동',
  application: { startsOn: '2026-12-14', endsOn: '2026-12-16' },
  url: 'https://www.applyhome.co.kr/x',
  catalogSlugs: ['sale-7'],
};
const catalog = {
  notices: [
    item('sale-7', {
      kind: '분양',
      supplier: 'LH',
      announceDate: '2026-12-01',
      title: '서초 분양',
    }),
  ],
};

test('저장한 청약홈 분양은 지금 공고로 한 줄을 만든다', () => {
  const [row] = toSavedNoticeRows([savedSale], catalog, [], now, {
    fetchedAt: '',
    notices: [sale],
  });
  assert.equal(row.notice_slug, 'applyhome-100');
  assert.equal(row.title, '서초 롯데캐슬 아트팰리스');
  assert.equal(row.location, '서울 서초구 서초동');
  assert.equal(row.status, SaleStatus.OPEN);
  assert.equal(row.detailHref, '/housing/sales/100');
  assert.equal(row.official_url, 'https://www.applyhome.co.kr/x');
  assert.equal(row.kindLabel, '민영');
  assert.equal(row.changed, false);
});

test('청약홈 분양의 접수 예정과 마감 상태를 읽는다', () => {
  const read = (application) =>
    toSavedNoticeRows([savedSale], catalog, [], now, {
      fetchedAt: '',
      notices: [{ ...sale, application }],
    })[0].status;
  assert.equal(read({ startsOn: '2026-12-16', endsOn: '2026-12-18' }), SaleStatus.UPCOMING);
  assert.equal(read({ startsOn: '2026-12-01', endsOn: '2026-12-14' }), SaleStatus.CLOSED);
});

test('스냅숏에 없는 청약홈 분양은 확인 필요로 남는다', () => {
  for (const sales of [{ fetchedAt: '', notices: [] }, null, undefined]) {
    const [row] = toSavedNoticeRows([savedSale], catalog, [], now, sales);
    assert.equal(row.status, SavedNoticeStatus.NEEDS_CHECK);
    assert.equal(row.title, '저장할 때 제목');
    assert.equal(row.location, '서울 서초구');
    assert.equal(row.detailHref, undefined);
    assert.equal(row.notice_slug, 'applyhome-100');
  }
});

test('청약홈 키와 묶인 카탈로그 slug를 둘 다 저장했으면 한 줄이다', () => {
  const rows = toSavedNoticeRows([savedSale, saved('sale-7', { kind: '분양' })], catalog, [], now, {
    fetchedAt: '',
    notices: [sale],
  });
  assert.equal(rows.length, 1);
  // 해제하면 묶인 키가 모두 풀리도록 청약홈 키를 대표로 쓴다.
  assert.equal(rows[0].notice_slug, 'applyhome-100');
  assert.equal(rows[0].detailHref, '/housing/sales/100');
});

test('카탈로그 별칭에 옛 원문 스냅숏이 있어도 분양 줄은 바뀜으로 보지 않는다', () => {
  const [row] = toSavedNoticeRows(
    [
      savedSale,
      saved('sale-7', {
        kind: '분양',
        official_snapshot: { recruitment: 'old-recruitment', version: 'old-version' },
      }),
    ],
    catalog,
    [],
    now,
    { fetchedAt: '', notices: [sale] },
  );
  assert.equal(row.changed, false);
});

test('묶인 카탈로그 slug로만 저장했으면 스냅숏이 있을 때 청약홈 줄이 된다', () => {
  const [row] = toSavedNoticeRows([saved('sale-7', { kind: '분양' })], catalog, [], now, {
    fetchedAt: '',
    notices: [sale],
  });
  assert.equal(row.notice_slug, 'applyhome-100');
  assert.equal(row.title, '서초 롯데캐슬 아트팰리스');
  assert.equal(row.detailHref, '/housing/sales/100');
  assert.equal(row.kindLabel, '민영');
});

test('묶인 카탈로그 slug로만 저장했고 스냅숏을 못 읽었으면 카탈로그 줄로 남는다', () => {
  for (const sales of [null, undefined]) {
    const [row] = toSavedNoticeRows([saved('sale-7', { kind: '분양' })], catalog, [], now, sales);
    assert.equal(row.notice_slug, 'sale-7');
    assert.equal(row.detailHref, '/housing/sale-7');
    assert.equal(row.kindLabel, '공공분양');
  }
});

test('임대 줄의 kindLabel은 공공임대다', () => {
  const [row] = toSavedNoticeRows([saved('a')], { notices: [item('a')] }, [], NOW);
  assert.equal(row.kindLabel, '공공임대');
});

test('정리된 상세가 있는 청약홈 분양은 그 상세를 열고 저장 키는 그대로다', () => {
  const organized = {
    ...catalog.notices[0],
    pdfStatus: 'parsed',
    pdfUrl: 'https://example.test/a.pdf',
    pdfHash: 'a'.repeat(64),
  };
  const [row] = toSavedNoticeRows(
    [savedSale],
    { notices: [organized] },
    [],
    now,
    { fetchedAt: '', notices: [sale] },
    [{ notice_slug: 'sale-7', document_version: housingDocumentVersion(organized) }],
  );
  assert.equal(row.detailHref, '/housing/sale-7');
  assert.equal(row.notice_slug, 'applyhome-100');
});

test('마감하고 경쟁 정보가 나온 청약홈 분양은 저장한 공고에서도 청약홈 화면을 연다', () => {
  const organized = {
    ...catalog.notices[0],
    pdfStatus: 'parsed',
    pdfUrl: 'https://example.test/a.pdf',
    pdfHash: 'a'.repeat(64),
  };
  const read = (endsOn) => {
    const application = { startsOn: '2026-12-01', endsOn };
    const [row] = toSavedNoticeRows(
      [savedSale],
      { notices: [organized] },
      [],
      now,
      { fetchedAt: '', notices: [{ ...sale, application, competition: { general: [] } }] },
      [{ notice_slug: 'sale-7', document_version: housingDocumentVersion(organized) }],
    );
    return [row.status, row.detailHref];
  };
  assert.deepEqual(read('2026-12-14'), [SaleStatus.CLOSED, '/housing/sales/100']);
  assert.deepEqual(read('2026-12-16'), [SaleStatus.OPEN, '/housing/sale-7']);
});
