import assert from 'node:assert/strict';
import test from 'node:test';

import { geocodeAddress } from './geocodeAddress.ts';

const KAKAO = 'https://dapi.kakao.com/v2/local/search/';
const VWORLD = 'https://api.vworld.kr/req/address';

/** routes: [predicate(url), body] — 처음 맞는 응답을 준다. 맞는 게 없으면 빈 결과. */
function fakeFetch(routes, calls = []) {
  return async (input, init) => {
    const url = new URL(String(input));
    calls.push({ url, init });
    for (const [match, body] of routes) {
      if (match(url)) return new Response(JSON.stringify(body), { status: 200 });
    }
    if (url.href.startsWith(VWORLD))
      return new Response(JSON.stringify({ response: { status: 'NOT_FOUND' } }), { status: 200 });
    return new Response(JSON.stringify({ documents: [] }), { status: 200 });
  };
}
const kakao = (endpoint, query) => (url) =>
  url.href.startsWith(`${KAKAO}${endpoint}.json`) &&
  (query === undefined || url.searchParams.get('query') === query);

const station = [
  kakao('category'),
  { documents: [{ place_name: '총신대입구(이수)역 4호선', distance: '310' }] },
];
const lot = [
  kakao('address', '서울특별시 서초구 방배동 1955'),
  {
    documents: [
      {
        address_type: 'REGION_ADDR',
        address_name: '서울 서초구 방배동 1955',
        x: '126.97399',
        y: '37.48972',
      },
    ],
  },
];

test('exact lot match with nearest station', async () => {
  const calls = [];
  const deps = { kakaoKey: 'test', fetch: fakeFetch([lot, station], calls) };
  assert.deepEqual(await geocodeAddress({ address: '서울특별시 서초구 방배동 1955' }, deps), {
    status: 'found',
    precision: 'exact',
    lat: 37.48972,
    lng: 126.97399,
    stationName: '총신대입구(이수)역 4호선',
    stationDistanceM: 310,
  });
  assert.ok(calls.every(({ init }) => init.headers.Authorization === 'KakaoAK test'));
  const category = calls.find(({ url }) => url.pathname.endsWith('category.json')).url.searchParams;
  assert.equal(category.get('category_group_code'), 'SW8');
  assert.equal(category.get('x'), '126.97399');
  assert.equal(category.get('y'), '37.48972');
  assert.equal(category.get('radius'), '2000');
  assert.equal(category.get('sort'), 'distance');
});

test('an exact match without a station nearby keeps the station empty', async () => {
  const deps = { kakaoKey: 'test', fetch: fakeFetch([lot]) };
  const result = await geocodeAddress({ address: '서울특별시 서초구 방배동 1955' }, deps);
  assert.equal(result.precision, 'exact');
  assert.equal(result.stationName, null);
  assert.equal(result.stationDistanceM, null);
});

test('region-only match is not a pin', async () => {
  const deps = {
    kakaoKey: 'test',
    fetch: fakeFetch([
      [kakao('address'), { documents: [{ address_type: 'REGION', x: '126.7', y: '37.3' }] }],
    ]),
  };
  const result = await geocodeAddress({ address: '경기도 시흥시 거모동, 군자동 일원' }, deps);
  assert.equal(result.status, 'not_found');
  assert.equal(result.precision, null);
  assert.equal(result.lat, null);
  assert.equal(result.lng, null);
});

test('a region match for a lot query is not a pin either', async () => {
  const deps = {
    kakaoKey: 'test',
    fetch: fakeFetch([
      [kakao('address'), { documents: [{ address_type: 'REGION', x: '127', y: '37' }] }],
    ]),
  };
  assert.equal(
    (await geocodeAddress({ address: '서울특별시 서초구 방배동 1955' }, deps)).status,
    'not_found',
  );
});

test('district keyword inside the sigungu is approximate without a station', async () => {
  const calls = [];
  const deps = {
    kakaoKey: 'test',
    fetch: fakeFetch(
      [
        [
          kakao('keyword', '시흥거모 공공주택지구 A-10블록'),
          { documents: [{ x: '126.75', y: '37.35', address_name: '경기 시흥시 거모동 1234' }] },
        ],
        station,
      ],
      calls,
    ),
  };
  const result = await geocodeAddress(
    { address: '경기도 시흥시 거모동, 군자동 일원 시흥거모 공공주택지구내 A-10블록' },
    deps,
  );
  assert.deepEqual(result, {
    status: 'found',
    precision: 'approximate',
    lat: 37.35,
    lng: 126.75,
    stationName: null,
    stationDistanceM: null,
  });
  assert.ok(!calls.some(({ url }) => url.pathname.endsWith('category.json')));
});

test('keyword result outside sigungu is ignored', async () => {
  const deps = {
    kakaoKey: 'test',
    fetch: fakeFetch([
      [
        kakao('keyword'),
        { documents: [{ x: '126.8', y: '37.3', address_name: '경기 안산시 단원구 선부동 1' }] },
      ],
    ]),
  };
  assert.equal(
    (await geocodeAddress({ address: '경기도 시흥시 거모동 일원 시흥거모 공공주택지구' }, deps))
      .status,
    'not_found',
  );
});

test('keyword result in a same-named 구 of another sido is ignored', async () => {
  const deps = {
    kakaoKey: 'test',
    fetch: fakeFetch([
      [
        kakao('keyword'),
        { documents: [{ x: '128.5', y: '35.9', address_name: '대구 북구 산격동 1' }] },
      ],
    ]),
  };
  const result = await geocodeAddress(
    { address: '부산광역시 북구 만덕동 일원', name: '만덕 아파트' },
    deps,
  );
  assert.equal(result.status, 'not_found');
});

test('complex name is the last keyword', async () => {
  const deps = {
    kakaoKey: 'test',
    fetch: fakeFetch([
      [
        kakao('keyword', '래미안 원페를라'),
        { documents: [{ x: '126.99', y: '37.48', address_name: '서울 서초구 방배동 818-14' }] },
      ],
    ]),
  };
  const result = await geocodeAddress(
    { address: '서울특별시 서초구 방배동 일원', name: '래미안 원페를라' },
    deps,
  );
  assert.equal(result.precision, 'approximate');
  assert.equal(result.lat, 37.48);
});

test('vworld is tried only when kakao fails and a key exists', async () => {
  const calls = [];
  const vworld = [
    (url) => url.href.startsWith(VWORLD) && url.searchParams.get('type') === 'PARCEL',
    { response: { status: 'OK', result: { point: { x: '126.97', y: '37.49' } } } },
  ];
  const deps = { kakaoKey: 'test', fetch: fakeFetch([vworld, station], calls) };
  const found = await geocodeAddress(
    { address: '서울특별시 서초구 방배동 1955' },
    { ...deps, vworldKey: 'k' },
  );
  assert.equal(found.precision, 'exact');
  assert.equal(found.lat, 37.49);
  assert.equal(found.stationName, '총신대입구(이수)역 4호선');
  const request = calls.find(({ url }) => url.href.startsWith(VWORLD)).url.searchParams;
  assert.equal(request.get('key'), 'k');
  assert.equal(request.get('address'), '서울특별시 서초구 방배동 1955');
  assert.equal(request.get('crs'), 'epsg:4326');

  calls.length = 0;
  assert.equal(
    (await geocodeAddress({ address: '서울특별시 서초구 방배동 1955' }, deps)).status,
    'not_found',
  );
  assert.ok(!calls.some(({ url }) => url.href.startsWith(VWORLD)));
});

test('vworld falls back to ROAD after PARCEL', async () => {
  const vworld = [
    (url) => url.href.startsWith(VWORLD) && url.searchParams.get('type') === 'ROAD',
    { response: { status: 'OK', result: { point: { x: '126.9', y: '37.4' } } } },
  ];
  const deps = { kakaoKey: 'test', vworldKey: 'k', fetch: fakeFetch([vworld]) };
  assert.equal(
    (await geocodeAddress({ address: '서울특별시 서초구 방배로 123' }, deps)).lng,
    126.9,
  );
});

test('an exact match in another sido is not a pin', async () => {
  const deps = {
    kakaoKey: 'test',
    fetch: fakeFetch([
      [
        kakao('address'),
        {
          documents: [
            {
              address_type: 'REGION_ADDR',
              address_name: '서울 동대문구 용두동 296-1',
              x: '127.03',
              y: '37.57',
            },
          ],
        },
      ],
    ]),
  };
  const result = await geocodeAddress(
    { address: '전남광주통합특별시 북구 용두동 296-1 번지 일원' },
    deps,
  );
  assert.equal(result.status, 'not_found');
  assert.equal(result.lat, null);
});

for (const written of ['광주', '광주광역시', '전남', '전라남도'])
  test(`'${written}' is the same sido as 전남광주통합특별시`, async () => {
    const deps = {
      kakaoKey: 'test',
      fetch: fakeFetch([
        [
          kakao('address'),
          {
            documents: [
              {
                address_type: 'REGION_ADDR',
                address_name: `${written} 북구 용두동 296-1`,
                x: '126.9',
                y: '35.2',
              },
            ],
          },
        ],
      ]),
    };
    const result = await geocodeAddress({ address: '전남광주통합특별시 북구 용두동 296-1' }, deps);
    assert.equal(result.precision, 'exact');
    assert.equal(result.lat, 35.2);
  });

test('a vworld point resolved in another sido is not a pin', async () => {
  const deps = {
    kakaoKey: 'test',
    vworldKey: 'k',
    fetch: fakeFetch([
      [
        (url) => url.href.startsWith(VWORLD),
        {
          response: {
            status: 'OK',
            refined: {
              text: '서울특별시 동대문구 용두동 296-1',
              structure: { level1: '서울특별시' },
            },
            result: { point: { x: '127.03', y: '37.57' } },
          },
        },
      ],
    ]),
  };
  const result = await geocodeAddress({ address: '전남광주통합특별시 북구 용두동 296-1' }, deps);
  assert.equal(result.status, 'not_found');
});

test('http error throws so the caller can retry later', async () => {
  const failingDeps = {
    kakaoKey: 'test',
    fetch: async () => new Response('slow down', { status: 429 }),
  };
  await assert.rejects(geocodeAddress({ address: '서울특별시 서초구 방배동 1955' }, failingDeps));
});

const dangsu = {
  address: '경기도 수원시 권선구 금곡동, 당수동 일원',
  name: '수원당수 A-5블록 신혼희망타운 행복주택',
};
const dangsuPlace = (place_name) => [
  kakao('keyword', '수원당수 A5블록 신혼희망타운'),
  {
    documents: [
      { place_name, address_name: '경기 수원시 권선구 당수동 412-17', x: '126.945', y: '37.284' },
    ],
  },
];

test('a complex name is retried without the block hyphen and the supply type', async () => {
  const routes = [dangsuPlace('수원당수A5블록신혼희망타운아파트 (2027년06월예정)')];
  const result = await geocodeAddress(dangsu, { kakaoKey: 'test', fetch: fakeFetch(routes) });
  assert.equal(result.status, 'found');
  assert.equal(result.precision, 'approximate');
  assert.equal(result.lat, 37.284);
});

test('the retried name must match the same block', async () => {
  for (const place of ['수원당수A3블록신혼희망타운아파트', '수원당수BA5블록아파트']) {
    const deps = { kakaoKey: 'test', fetch: fakeFetch([dangsuPlace(place)]) };
    assert.equal((await geocodeAddress(dangsu, deps)).status, 'not_found', place);
  }
});

test('a complex name without a block is not widened', async () => {
  const calls = [];
  const deps = { kakaoKey: 'test', fetch: fakeFetch([], calls) };
  await geocodeAddress({ ...dangsu, name: '수원당수 행복주택' }, deps);
  assert.deepEqual(
    calls.map(({ url }) => url.searchParams.get('query')),
    ['수원당수 행복주택'],
  );
});
