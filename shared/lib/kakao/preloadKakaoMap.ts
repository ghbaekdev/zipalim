import { preconnect, preload } from 'react-dom';

import { kakaoMapSdkUrl } from './loadKakaoMap';

/** SDK 본체와 지도 그림을 주는 서버 */
const ASSET_ORIGINS = ['https://t1.kakaocdn.net', 'https://mts.kakaocdn.net'];

/** 지도가 첫 화면인 페이지에서 부른다. 화면 코드가 준비되기 전에 SDK를 받고 지도 서버에 미리 연결한다. */
export function preloadKakaoMap(appKey: string | undefined) {
  if (!appKey) return;
  preload(kakaoMapSdkUrl(appKey), { as: 'script', fetchPriority: 'high' });
  for (const origin of ASSET_ORIGINS) preconnect(origin);
}
