const SCRIPT_ID = 'kakao-maps-sdk';
/** 스크립트를 받고 `kakao.maps.load`가 불릴 때까지 기다리는 최대 시간 */
const LOAD_TIMEOUT_MS = 10_000;

export const kakaoMapSdkUrl = (appKey: string) =>
  `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${encodeURIComponent(appKey)}&autoload=false`;

let pending: Promise<typeof kakao> | null = null;

/**
 * 카카오 지도 SDK를 한 번만 불러온다. 같은 페이지에서 여러 번 불러도 스크립트는 하나다.
 * 스크립트를 받지 못하거나 시간 안에 준비되지 않으면 reject하고, 다음 호출에서 처음부터 다시 시도한다.
 * (콘솔에서 지도 서비스가 꺼져 있으면 `kakao.maps.load`가 불리지 않아 시간 초과로 끝난다.)
 */
export function loadKakaoMap(appKey: string): Promise<typeof kakao> {
  if (window.kakao?.maps?.LatLng) return Promise.resolve(window.kakao);
  pending ??= insertScript(appKey).catch((error: unknown) => {
    pending = null;
    document.getElementById(SCRIPT_ID)?.remove();
    throw error;
  });
  return pending;
}

function insertScript(appKey: string): Promise<typeof kakao> {
  return new Promise((resolve, reject) => {
    const timer = window.setTimeout(
      () => reject(new Error('카카오 지도 SDK가 제시간에 준비되지 않았어요')),
      LOAD_TIMEOUT_MS,
    );
    const fail = (error: Error) => {
      window.clearTimeout(timer);
      reject(error);
    };

    const script = document.createElement('script');
    script.id = SCRIPT_ID;
    script.async = true;
    script.src = kakaoMapSdkUrl(appKey);
    script.onerror = () => fail(new Error('카카오 지도 SDK를 받지 못했어요'));
    script.onload = () => {
      const sdk = window.kakao;
      if (!sdk?.maps?.load) {
        fail(new Error('카카오 지도 SDK가 비어 있어요'));
        return;
      }
      sdk.maps.load(() => {
        window.clearTimeout(timer);
        resolve(sdk);
      });
    };
    document.head.appendChild(script);
  });
}
