/** 확대가 끝난 뒤 새 타일을 기다리는 최대 시간. 타일이 늦거나 오지 않아도 확대가 막히지 않게 한다. */
const TILE_WAIT_MS = 600;
/** 새 타일이 서서히 나타나는 시간. 그 전에 다음 단계를 시작하면 옛 타일이 먼저 사라져 화면이 빈다. */
const TILE_FADE_MS = 200;

/**
 * 확대·축소 한 단계가 끝나고 새 타일이 뜰 때까지 휠 입력을 흘려보낸다.
 * 트랙패드는 휠 이벤트를 쉬지 않고 보내는데, 카카오 지도는 움직이는 도중에도 다음 단계를 겹쳐 시작한다.
 * 그러면 단계가 다 끝날 때까지 타일을 바꾸지 않아, 처음 레벨의 지도가 조각처럼 줄거나 흐리게 커진 채 남는다.
 */
export function holdWheelWhileZooming(
  sdk: typeof kakao,
  map: kakao.maps.Map,
  container: HTMLElement,
): () => void {
  let holding = false;
  let timer: number | undefined;

  const hold = () => {
    window.clearTimeout(timer);
    holding = true;
  };
  const releaseAfter = (delay: number) => {
    if (!holding) return;
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      holding = false;
    }, delay);
  };
  const onIdle = () => releaseAfter(TILE_WAIT_MS);
  const onTilesLoaded = () => releaseAfter(TILE_FADE_MS);
  const onWheel = (event: WheelEvent) => {
    if (!holding) return;
    // 막지 않으면 핀치가 브라우저의 페이지 확대로 넘어간다.
    event.preventDefault();
    event.stopPropagation();
  };

  sdk.maps.event.addListener(map, 'zoom_start', hold);
  sdk.maps.event.addListener(map, 'idle', onIdle);
  sdk.maps.event.addListener(map, 'tilesloaded', onTilesLoaded);
  container.addEventListener('wheel', onWheel, { capture: true, passive: false });
  return () => {
    window.clearTimeout(timer);
    sdk.maps.event.removeListener(map, 'zoom_start', hold);
    sdk.maps.event.removeListener(map, 'idle', onIdle);
    sdk.maps.event.removeListener(map, 'tilesloaded', onTilesLoaded);
    container.removeEventListener('wheel', onWheel, { capture: true });
  };
}
