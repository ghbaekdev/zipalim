import assert from 'node:assert/strict';
import test from 'node:test';

import { ApplicationStatus } from '../model/applicationStatus.ts';
import { housingApplicationPeriod, housingApplicationStatus } from './housingApplicationPeriod.ts';
import { isHousingDetailTarget } from './isHousingDetailTarget.ts';
import { isRentalListTarget } from './isRentalListTarget.ts';

const now = Date.parse('2026-12-12T12:00:00+09:00');
const notice = (fields) => ({
  slug: 'gh-1',
  kind: '임대',
  pdfStatus: 'parsed',
  regions: ['경기도 남양주시'],
  announceDate: '2026-12-01',
  startsOn: '2026-12-10',
  endsOn: '2026-12-20',
  ...fields,
});
const undated = (fields) => notice({ startsOn: null, endsOn: null, ...fields });
const facts = (application) => ({ application: { methods: [], ...application } });

test('a closing date without a time stays open through that day in Korea', () => {
  const extracted = facts({ opensAt: '2026-12-01', closesAt: '2026-12-24' });
  const at = (time) => housingApplicationStatus(notice(), extracted, Date.parse(time));
  assert.equal(at('2026-12-24T23:30:00+09:00'), ApplicationStatus.OPEN);
  assert.equal(at('2026-12-25T00:00:30+09:00'), ApplicationStatus.CLOSED);
});

test('the extracted period replaces the catalog period, times included', () => {
  const extracted = facts({ opensAt: '2026-12-14T10:00', closesAt: '2026-12-17T16:00' });
  assert.deepEqual(housingApplicationPeriod(notice(), extracted), {
    opensAt: Date.parse('2026-12-14T10:00:00+09:00'),
    closesAt: Date.parse('2026-12-17T16:00:00+09:00'),
  });
  assert.equal(housingApplicationStatus(notice(), extracted, now), ApplicationStatus.UPCOMING);
  assert.equal(housingApplicationStatus(notice(), null, now), ApplicationStatus.OPEN);
  assert.equal(
    housingApplicationPeriod(notice(), facts({ opensAt: '2026-12-14', closesAt: null })).closesAt,
    Date.parse('2026-12-20T23:59:59+09:00'),
    'a value Muse could not settle falls back to the catalog',
  );
});

test('targets open and upcoming notices nationwide', () => {
  const target = (item, extracted = null) => isHousingDetailTarget(item, extracted, now);
  assert.equal(target(notice()), true);
  assert.equal(target(notice({ regions: ['부산광역시 해운대구', '인천광역시 서구'] })), true);
  assert.equal(target(notice({ regions: ['부산광역시 해운대구'] })), true);
  assert.equal(target(notice({ endsOn: '2026-12-11' })), false);
  assert.equal(target(notice({ startsOn: null, endsOn: '2026-12-18' })), true);
  assert.equal(target(notice({ pdfStatus: 'cancelled' })), false);
  assert.equal(target(notice({ duplicateOf: 'gh-2' })), false);
});

test('sale notices are organized nationwide but stay out of the rental list', () => {
  const busan = { regions: ['부산광역시 해운대구'] };
  const sale = (fields) => notice({ kind: '분양', ...fields });
  assert.equal(isHousingDetailTarget(sale(busan), null, now), true);
  assert.equal(isHousingDetailTarget(notice(busan), null, now), true);
  assert.equal(isHousingDetailTarget(sale({ ...busan, endsOn: '2026-12-11' }), null, now), false);
  assert.equal(isRentalListTarget(sale(), null, now), false);
  assert.equal(isRentalListTarget(notice(), null, now), true);
  assert.equal(isRentalListTarget(notice(busan), null, now), true);
});

test('an undated notice is a target for 60 days unless Muse found that it closed', () => {
  const target = (item, extracted = null) => isHousingDetailTarget(item, extracted, now);
  assert.equal(target(undated({ announceDate: '2026-10-13' })), true);
  assert.equal(target(undated({ announceDate: '2026-10-12' })), false);
  assert.equal(target(undated({ announceDate: null })), false);
  assert.equal(target(undated(), facts({ opensAt: '2026-12-02', closesAt: '2026-12-03' })), false);
  assert.equal(
    target(notice({ pdfStatus: 'correction_pending', endsOn: '2026-12-03' })),
    true,
    'a correction may have moved the old closing date',
  );
});

test('a correction is read until its saved deadline however old the announcement is', () => {
  const old = { pdfStatus: 'correction_pending', announceDate: '2026-09-04' };
  const target = (fields) => isHousingDetailTarget(notice({ ...old, ...fields }), null, now);
  assert.equal(target({ endsOn: '2027-11-30' }), true);
  assert.equal(target({ endsOn: '2026-12-11' }), false);
  assert.equal(target({ endsOn: null }), false);
});

test('a closed correction leaves the rental list but its document is still looked for', () => {
  const closed = notice({
    pdfStatus: 'correction_pending',
    endsOn: '2026-12-11',
    checkedAt: '2026-12-12T01:00:00.000Z',
  });
  assert.equal(isHousingDetailTarget(closed, null, now), true);
  assert.equal(isRentalListTarget(closed, null, now), false);
  assert.equal(isRentalListTarget({ ...closed, checkedAt: undefined }, null, now), true);
});
