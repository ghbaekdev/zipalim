import assert from 'node:assert/strict';
import test from 'node:test';

import { BenefitSort, defaultBenefitFilters, MarriageFilter } from '../model/types.ts';
import { readBenefitFilters, writeBenefitFilters } from './benefitSearchParams.ts';

const regions = { 서울특별시: ['서초구', '강남구'], 경기도: ['수원시'] };
const read = (search) => readBenefitFilters(new URLSearchParams(search), regions);

test('an empty address means the default filters', () => {
  assert.deepEqual(read(''), defaultBenefitFilters);
  assert.equal(writeBenefitFilters(new URLSearchParams(), defaultBenefitFilters).size, 0);
});

test('filters survive a round trip and keep the search term', () => {
  const filters = {
    ...defaultBenefitFilters,
    audience: 'newlywed',
    sido: '서울특별시',
    sigungu: '서초구',
    status: MarriageFilter.PROSPECTIVE,
    includeBroad: false,
    hideStale: false,
    categories: new Set(['housing_rent', 'wedding']),
    sort: BenefitSort.AMOUNT,
  };
  const params = writeBenefitFilters(new URLSearchParams('q=전세'), filters);
  assert.equal(params.get('q'), '전세');
  assert.deepEqual(readBenefitFilters(new URLSearchParams(params.toString()), regions), filters);
});

test('age, marriage years and home ownership never reach the address', () => {
  const params = writeBenefitFilters(new URLSearchParams(), {
    ...defaultBenefitFilters,
    age: '32',
    years: '2',
    ownsHome: true,
  });
  assert.equal(params.toString(), '');
  const shared = read('age=32&years=2&ownsHome=true');
  assert.deepEqual([shared.age, shared.years, shared.ownsHome], ['', '', false]);
});

test('unknown values fall back to the defaults', () => {
  assert.deepEqual(
    read('audience=x&region=없는도&status=x&category=x,constructor&sort=x&broad=x&stale=x'),
    defaultBenefitFilters,
  );
  assert.deepEqual(read('region=constructor'), defaultBenefitFilters);
  const wrongDistrict = read('region=경기도|서초구');
  assert.deepEqual([wrongDistrict.sido, wrongDistrict.sigungu], ['경기도', '']);
});
