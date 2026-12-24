import assert from 'node:assert/strict';
import test from 'node:test';

import { depositRange } from '../../../entities/housing-notices/lib/convertRent.ts';
import { manualTerms, toRentConversion } from './toRentConversion.ts';

const terms = {
  increase: { ratePercent: 6, maxRentShare: 0.6 },
  decrease: { ratePercent: 3.5, maxDepositShare: null },
  stepKrw: 1000000,
};
const conversion = { allowed: true, ...terms, notes: ['연 1회만 할 수 있어요.'], source: {} };
const home = (fields = {}) => ({
  supplyType: '신혼부부·한부모가족',
  houseType: '36A',
  exclusiveAreaM2: 36.96,
  count: 20,
  depositKrw: 101988000,
  monthlyRentKrw: 424950,
  salePriceKrw: null,
  ...fields,
});
const detail = ({ tenure = '월세', units = [home()], locations, ...facts } = {}) => ({
  facts: { tenure, conversion, ...facts },
  locations: locations ?? [{ name: '부천상동 행복주택', address: '', units, source: {} }],
});

test('이율이 있는 월세 공고는 계산기로 보인다', () => {
  const { kind, notes, places, ...rest } = toRentConversion(detail());
  assert.equal(kind, 'calculator');
  assert.deepEqual(notes, conversion.notes);
  assert.deepEqual(rest.terms, terms);
  assert.equal(places[0].name, '부천상동 행복주택');
  assert.equal(places[0].units[0].label, '신혼부부·한부모가족 36A');
  assert.equal(places[0].units[0].maxDepositKrw, null);
});

test('전환 조건이 없거나 월세가 아니면 보이지 않는다', () => {
  assert.equal(toRentConversion(detail({ conversion: undefined })), null);
  assert.equal(toRentConversion(detail({ conversion: null })), null);
  assert.equal(toRentConversion(detail({ tenure: '전세' })), null);
});

test('전환할 수 없는 공고와 이율이 없는 공고를 나눈다', () => {
  const none = { ...conversion, increase: null, decrease: null };
  assert.equal(toRentConversion(detail({ conversion: none })).kind, 'manual');
  assert.deepEqual(toRentConversion(detail({ conversion: { ...none, allowed: false } })), {
    kind: 'blocked',
    notes: conversion.notes,
  });
});

test('규격의 이름이 섞인 안내 문장은 뺀다', () => {
  // rent-21693에 저장된 문장을 줄인 것
  const notes = ['한도 비율은 null로 두고 locations에 적었어요.', ...conversion.notes];
  for (const allowed of [true, false])
    assert.deepEqual(
      toRentConversion(detail({ conversion: { ...conversion, allowed, notes } })).notes,
      conversion.notes,
    );
  const only = { ...conversion, notes: notes.slice(0, 1) };
  assert.deepEqual(toRentConversion(detail({ conversion: only })).notes, []);
});

test('금액을 모르는 주택형은 빼고, 남은 게 없으면 보이지 않는다', () => {
  const unpriced = [home({ depositKrw: null }), home({ monthlyRentKrw: 0 })];
  assert.equal(
    toRentConversion(detail({ units: [...unpriced, home()] })).places[0].units.length,
    1,
  );
  assert.equal(toRentConversion(detail({ units: unpriced })), null);
});

test('이름이 같은 단지를 합치고 같은 줄은 하나만 남긴다', () => {
  const place = (name) => ({ name, address: '', units: [home(), home({ count: 3 })], source: {} });
  const locations = [...Array(200).fill(place('가동')), place('나동')];
  const { places } = toRentConversion(detail({ locations }));
  assert.deepEqual(
    places.map(({ name, units }) => [name, units.length]),
    [
      ['가동', 1],
      ['나동', 1],
    ],
  );
});

test('이름이 같고 금액이 다른 주택형은 금액으로 구분한다', () => {
  const units = [home(), home({ depositKrw: 100000000, monthlyRentKrw: 400000 })];
  const options = toRentConversion(detail({ units })).places[0].units;
  assert.equal(options[1].label, '신혼부부·한부모가족 36A · 보증금 1억원 / 월 40만원');
  assert.notEqual(options[0].key, options[1].key);
});

test('직접 입력한 이율은 월세가 0원이 될 때까지만 올린다', () => {
  const unit = {
    depositKrw: 10000000,
    monthlyRentKrw: 300000,
    minDepositKrw: null,
    maxDepositKrw: null,
  };
  const manual = manualTerms(6);
  assert.equal(manual.decrease, null);
  assert.equal(depositRange(unit, manual).maxKrw, 70000000);
});
