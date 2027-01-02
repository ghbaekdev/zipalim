import assert from 'node:assert/strict';
import test from 'node:test';

import { BenefitSort, defaultBenefitFilters as defaults } from '../model/types.ts';
import { MarriageFilter } from '../model/types.ts';
import { countDetailFilters, countLocalBenefits, filterBenefits } from './filterBenefits.ts';

const benefit = (id, over = {}) => ({
  service_id: id,
  name: `혜택 ${id}`,
  sido: null,
  sigungu: null,
  relevance: 'core',
  youth_relevance: null,
  stale_suspect: false,
  prospective_allowed: true,
  marriage_max_years: null,
  age_min: null,
  age_max: null,
  homeless_required: false,
  category: 'wedding',
  amount_max_krw: null,
  ...over,
});
const ids = (benefits, filters = {}, query = '') =>
  filterBenefits(benefits, { ...defaults, ...filters }, query).shown.map((b) => b.service_id);

test('drops incidental and stale benefits, sorts by largest amount', () => {
  const list = [
    benefit('a', { amount_max_krw: 100 }),
    benefit('b', { relevance: 'incidental' }),
    benefit('c', { stale_suspect: true }),
    benefit('d', { amount_max_krw: 500 }),
  ];
  assert.deepEqual(ids(list), ['d', 'a']);
  assert.deepEqual(ids(list, { hideStale: false }), ['d', 'a', 'c']);
});

test('puts housing first, then marriage, living costs and the rest, largest amount first inside', () => {
  const list = [
    benefit('startup', { category: 'other', amount_max_krw: 900 }),
    benefit('job', { category: 'employment', amount_max_krw: 800 }),
    benefit('saving', { category: 'asset_building', amount_max_krw: 700 }),
    benefit('wedding', { category: 'wedding', amount_max_krw: 600 }),
    benefit('rent', { category: 'housing_rent', amount_max_krw: 100 }),
    benefit('loan', { category: 'housing_loan', amount_max_krw: 200 }),
  ];
  assert.deepEqual(ids(list), ['loan', 'rent', 'wedding', 'saving', 'startup', 'job']);
  assert.deepEqual(ids(list, { sort: BenefitSort.AMOUNT }), [
    'startup',
    'job',
    'saving',
    'wedding',
    'loan',
    'rent',
  ]);
});

test('region keeps national, province and the picked district', () => {
  const list = [
    benefit('nat'),
    benefit('seoul', { sido: '서울특별시' }),
    benefit('seocho', { sido: '서울특별시', sigungu: '서초구' }),
    benefit('gangnam', { sido: '서울특별시', sigungu: '강남구' }),
    benefit('gg', { sido: '경기도' }),
  ];
  assert.deepEqual(ids(list, { sido: '서울특별시' }).sort(), ['gangnam', 'nat', 'seocho', 'seoul']);
  assert.deepEqual(ids(list, { sido: '서울특별시', sigungu: '서초구' }).sort(), [
    'nat',
    'seocho',
    'seoul',
  ]);
});

test('marriage, age, home and query filters', () => {
  const list = [
    benefit('married-only', { prospective_allowed: false, marriage_max_years: 3 }),
    benefit('young', { age_max: 30 }),
    benefit('homeless', { homeless_required: true }),
  ];
  assert.deepEqual(ids(list, { status: MarriageFilter.PROSPECTIVE }), ['young', 'homeless']);
  assert.deepEqual(ids(list, { status: MarriageFilter.MARRIED, years: '5' }), [
    'young',
    'homeless',
  ]);
  assert.deepEqual(ids(list, { age: '35' }), ['married-only', 'homeless']);
  assert.deepEqual(ids(list, { ownsHome: true }), ['married-only', 'young']);
  assert.deepEqual(ids(list, {}, '  YOUNG '), ['young']);
  assert.deepEqual(ids(list, {}, '없는 혜택'), []);
});

test('category counts come before the category filter and keep picked empty ones', () => {
  const list = [
    benefit('a', { category: 'wedding' }),
    benefit('b', { category: 'wedding' }),
    benefit('c', { category: 'housing_rent' }),
  ];
  const result = filterBenefits(
    list,
    { ...defaults, categories: new Set(['housing_rent', 'health_checkup']) },
    '',
  );
  assert.deepEqual(
    result.shown.map((b) => b.service_id),
    ['c'],
  );
  assert.equal(result.counts.get('wedding'), 2);
  assert.deepEqual(result.categoryOptions, ['wedding', 'housing_rent', 'health_checkup']);
});

test('local counts skip incidental and province-wide benefits', () => {
  assert.deepEqual(
    countLocalBenefits([
      benefit('a', { sido: '서울특별시', sigungu: '서초구' }),
      benefit('b', { sido: '서울특별시', sigungu: '서초구', relevance: 'incidental' }),
      benefit('c', { sido: '서울특별시' }),
    ]),
    { '서울특별시|서초구': 1 },
  );
});

test('detail filter count ignores years unless married', () => {
  assert.equal(countDetailFilters(defaults), 0);
  assert.equal(countDetailFilters({ ...defaults, years: '2' }), 0);
  assert.equal(
    countDetailFilters({ ...defaults, years: '2', status: MarriageFilter.MARRIED, age: '30' }),
    2,
  );
  assert.equal(countDetailFilters({ ...defaults, includeBroad: false, hideStale: false }), 2);
});

test('audience picks the relevance of that audience; all takes the higher one', () => {
  const list = [
    benefit('newlywed', { relevance: 'core', youth_relevance: null }),
    benefit('youth', { relevance: null, youth_relevance: 'core' }),
    benefit('both', { relevance: 'includes', youth_relevance: 'core' }),
  ];
  assert.deepEqual(ids(list, { audience: 'youth' }).sort(), ['both', 'youth']);
  assert.deepEqual(ids(list, { audience: 'newlywed' }).sort(), ['both', 'newlywed']);
  assert.deepEqual(ids(list, { audience: 'newlywed', includeBroad: false }), ['newlywed']);
  assert.deepEqual(ids(list).sort(), ['both', 'newlywed', 'youth']);
});

test('a chosen audience counts as a detail filter', () => {
  assert.equal(countDetailFilters({ ...defaults, audience: 'youth' }), 1);
});
