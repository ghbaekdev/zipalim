import {
  GeocodePrecision,
  type GeocodeResult,
  GeocodeStatus,
  STATION_RADIUS_M,
} from '../model/types.ts';
import { addressQuery } from './addressQuery.ts';
import { blockSearchName } from './blockSearchName.ts';

type GeocodeDeps = {
  kakaoKey: string;
  vworldKey?: string;
  fetch?: typeof fetch;
};

type Point = { lat: number; lng: number };
type KakaoDocument = {
  x: string;
  y: string;
  address_type?: string;
  address_name?: string;
  place_name?: string;
  distance?: string;
};
type VworldResponse = {
  response?: {
    status?: string;
    /** 브이월드가 해석한 주소. `structure.level1`이 시·도다. */
    refined?: { text?: string; structure?: { level1?: string } };
    result?: { point?: { x: string; y: string } };
  };
};

const KAKAO_LOCAL = 'https://dapi.kakao.com/v2/local/search';
const VWORLD_ADDRESS = 'https://api.vworld.kr/req/address';
/** 지번(`REGION_ADDR`)·도로명(`ROAD_ADDR`)까지 일치한 결과. `REGION`·`ROAD`는 동·길 중심일 뿐이다. */
const EXACT_ADDRESS_TYPES = ['REGION_ADDR', 'ROAD_ADDR'];
const SUBWAY_STATION = 'SW8';
const VWORLD_TYPES = ['PARCEL', 'ROAD'];

const NOT_FOUND: GeocodeResult = {
  status: GeocodeStatus.NOT_FOUND,
  precision: null,
  lat: null,
  lng: null,
  stationName: null,
  stationDistanceM: null,
};

async function getJson<T>(fetcher: typeof fetch, url: URL, init?: RequestInit): Promise<T> {
  const response = await fetcher(url, init);
  // 키가 쿼리에 들어가는 요청도 있으니 주소는 경로까지만 남긴다.
  if (!response.ok) throw new Error(`geocode ${url.origin}${url.pathname} ${response.status}`);
  return (await response.json()) as T;
}

function toPoint({ x, y }: { x: string; y: string }): Point | null {
  const lat = Number(y);
  const lng = Number(x);
  return Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : null;
}

/** 새로 합친 시·도. 카카오·브이월드가 옛 이름으로 돌려줘도 같은 시·도로 본다. */
const SIDO_ALIASES: Record<string, string[]> = {
  전남광주통합특별시: ['광주', '광주광역시', '전남', '전라남도'],
};

/** 카카오 `address_name`의 시·도(`경기`, `충남`, `전남광주통합특별시` …)가 주소의 시·도인지. */
function isSameSido(written: string, sido: string) {
  if (written === sido || sido.startsWith(written)) return true;
  if (SIDO_ALIASES[sido]?.includes(written)) return true;
  if (written.length !== 2) return false;
  return sido.includes(written) || (sido[0] === written[0] && sido.includes(written[1]));
}

function isInsideRegion(addressName: string | undefined, sido: string, sigungu: string | null) {
  const [written, ...rest] = (addressName ?? '').trim().split(/\s+/);
  if (!written || !isSameSido(written, sido)) return false;
  if (!sigungu) return true;
  const tail = rest.join(' ');
  return tail === sigungu || tail.startsWith(`${sigungu} `);
}

/**
 * 공고 주소를 지도 위치로 바꾼다.
 * 지번·도로명까지 맞으면 `exact`(가까운 역 포함), 지구·블록·단지 이름으로 시군구 안에서 찾으면 `approximate`,
 * 동·읍·면 중심으로만 잡히면 핀을 찍지 않도록 `not_found`다. HTTP 오류는 다음에 다시 조회하도록 던진다.
 */
export async function geocodeAddress(
  input: { address: string; name?: string },
  deps: GeocodeDeps,
): Promise<GeocodeResult> {
  const fetcher = deps.fetch ?? fetch;
  const headers = { Authorization: `KakaoAK ${deps.kakaoKey}` };
  const { query, exact, keywords, sido, sigungu } = addressQuery(input.address);

  async function kakao(endpoint: string, params: Record<string, string>) {
    const url = new URL(`${KAKAO_LOCAL}/${endpoint}.json`);
    for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
    const body = await getJson<{ documents?: KakaoDocument[] }>(fetcher, url, { headers });
    return body.documents ?? [];
  }

  async function vworld(type: string) {
    const url = new URL(VWORLD_ADDRESS);
    const params = {
      service: 'address',
      request: 'getcoord',
      version: '2.0',
      crs: 'epsg:4326',
      type,
      address: query,
      format: 'json',
      key: deps.vworldKey ?? '',
    };
    for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
    const { response } = await getJson<VworldResponse>(fetcher, url);
    if (response?.status === 'OK' && response.result?.point) {
      // 해석한 주소를 돌려주면 다른 시·도의 같은 동·지번이 아닌지 확인한다. 없으면 그대로 믿는다.
      const level1 = response.refined?.structure?.level1;
      if (level1 && !isSameSido(level1, sido)) return null;
      return toPoint(response.result.point);
    }
    if (response?.status === 'NOT_FOUND') return null;
    throw new Error(`geocode vworld ${response?.status ?? 'no status'}`);
  }

  async function exactPoint() {
    if (!exact) return null;
    const documents = await kakao('address', { query });
    // 카카오는 모르는 시·도·구 이름을 건너뛰고 다른 도시의 같은 동·지번을 줄 수 있다.
    // 새로 생긴 구 이름 때문에 시군구는 보지 않고 시·도만 확인한다.
    const match = documents.find(
      ({ address_type, address_name }) =>
        EXACT_ADDRESS_TYPES.includes(address_type ?? '') &&
        isSameSido((address_name ?? '').trim().split(/\s+/)[0] ?? '', sido),
    );
    if (match) return toPoint(match);
    if (!deps.vworldKey) return null;
    for (const type of VWORLD_TYPES) {
      const point = await vworld(type);
      if (point) return point;
    }
    return null;
  }

  const point = await exactPoint();
  if (point) {
    const [station] = await kakao('category', {
      category_group_code: SUBWAY_STATION,
      x: String(point.lng),
      y: String(point.lat),
      radius: String(STATION_RADIUS_M),
      sort: 'distance',
    });
    return {
      status: GeocodeStatus.FOUND,
      precision: GeocodePrecision.EXACT,
      ...point,
      stationName: station?.place_name ?? null,
      stationDistanceM: station?.distance ? Number(station.distance) : null,
    };
  }

  async function keywordPoint(name: string, isSamePlace: (placeName: string) => boolean) {
    const documents = await kakao('keyword', { query: name });
    const match = documents.find(
      ({ address_name, place_name }) =>
        isInsideRegion(address_name, sido, sigungu) && isSamePlace(place_name ?? ''),
    );
    return match ? toPoint(match) : null;
  }

  async function approximatePoint() {
    const name = input.name?.trim();
    const names = [...keywords, name].filter((value): value is string => Boolean(value));
    for (const value of new Set(names)) {
      const found = await keywordPoint(value, () => true);
      if (found) return found;
    }
    // 공고의 `A-5블록`이 지도에는 `A5블록`으로 등록돼 있기도 하다.
    const block = name ? blockSearchName(name) : null;
    if (!block || names.includes(block.query)) return null;
    return keywordPoint(block.query, block.isSameBlock);
  }

  const approximate = await approximatePoint();
  if (approximate)
    return {
      status: GeocodeStatus.FOUND,
      precision: GeocodePrecision.APPROXIMATE,
      ...approximate,
      stationName: null,
      stationDistanceM: null,
    };
  return NOT_FOUND;
}
