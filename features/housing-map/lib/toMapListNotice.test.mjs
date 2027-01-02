import assert from 'node:assert/strict';
import test from 'node:test';

import { HousingTenure } from '../../../entities/housing-notices/model/housingDetail.ts';
import { MyhomeKind } from '../../../entities/housing-notices/model/types.ts';
import { MapNoticeStatus } from '../model/types.ts';
import { filterMapNotices } from './filterMapNotices.ts';
import { emptyMapFilters } from './mapSearchParams.ts';
import { pinLabel, placeLabel } from './pinText.ts';
import { toMapListNotice } from './toMapListNotice.ts';

const unit = (values) => ({
  supplyType: '신혼부부',
  houseType: '59A',
  exclusiveAreaM2: 59,
  supplyAreaM2: null,
  count: 1,
  depositKrw: null,
  monthlyRentKrw: null,
  salePriceKrw: null,
  ...values,
});
const notice = (kind, units, values) => ({
  key: 'a',
  kind,
  tenure: kind === MyhomeKind.SALE ? HousingTenure.SALE : HousingTenure.MONTHLY,
  status: MapNoticeStatus.OPEN,
  regions: ['서울특별시|마포구'],
  recruitUnits: null,
  listsLowestOnly: false,
  group: null,
  match: null,
  places: [
    {
      name: '마포',
      address: '서울 마포구 1',
      position: { lat: 37.5, lng: 127 },
      approximate: false,
      station: null,
      units,
      sourcePage: 3,
    },
  ],
  ...values,
});

test('주택형을 빼고 같은 집은 한 번만 적는다', () => {
  const rent = [unit({ depositKrw: 1_000_0000 }), unit({ depositKrw: 2_000_0000 })];
  const [place] = toMapListNotice(notice(MyhomeKind.RENT, rent)).places;
  assert.equal('units' in place, false);
  assert.equal('sourcePage' in place, false);
  assert.deepEqual(place.homes, [{ exclusiveAreaM2: 59, salePriceKrw: null }]);
});

test('핀 글자는 먼저 보여줄 묶음의 금액으로 만든다', () => {
  const units = [
    unit({ supplyType: '청년', depositKrw: 10_000_000, monthlyRentKrw: 100_000 }),
    unit({ depositKrw: 50_000_000, monthlyRentKrw: 200_000 }),
  ];
  const group = { label: '신혼부부', types: ['신혼부부'], places: [0], figures: [] };
  const full = notice(MyhomeKind.RENT, units, { group });
  const light = toMapListNotice(full);
  assert.equal(placeLabel(light, light.places[0], null), '5,000만/20만');
  // 주택형을 받은 뒤에는 고른 유형으로 다시 만든다.
  const loaded = { ...light.places[0], units, sourcePage: 3 };
  assert.equal(placeLabel(light, loaded, null), pinLabel(full, full.places[0], null));
});

test('면적과 분양가를 같은 집에서 함께 본다', () => {
  const sale = toMapListNotice(
    notice(MyhomeKind.SALE, [
      unit({ exclusiveAreaM2: 59, salePriceKrw: 500_000_000 }),
      unit({ exclusiveAreaM2: 84, salePriceKrw: 900_000_000, minSalePriceKrw: 800_000_000 }),
    ]),
  );
  const count = (values) =>
    filterMapNotices([sale], { ...emptyMapFilters, ...values }, null).length;
  assert.equal(count({ areaMin: 80, priceMax: 850_000_000 }), 1);
  assert.equal(count({ areaMin: 80, priceMax: 700_000_000 }), 0);
  assert.equal(count({ areaMax: 60, priceMax: 700_000_000 }), 1);
});
