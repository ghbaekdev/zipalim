import type { PinSize } from './clusterPoints';
import { overlaps, pointBox } from './clusterPoints.ts';

type Point = { id: string; position: { lat: number; lng: number } };

/**
 * 묶지 않고 모두 그릴 때, 앞의 핀과 겹쳐 점으로 줄일 핀의 id. 앞에 있는 핀일수록 먼저 자리를 차지한다.
 * 점은 아주 작아 겹침을 보지 않는다.
 */
export function declutterPoints<T extends Point>(
  points: T[],
  metersPerPixel: number,
  sizeOf: (point: T) => PinSize,
): Set<string> {
  const kept: ReturnType<typeof pointBox>[] = [];
  const dots = new Set<string>();
  for (const point of points) {
    const box = pointBox(point.position, metersPerPixel, sizeOf(point));
    if (kept.some((other) => overlaps(box, other))) dots.add(point.id);
    else kept.push(box);
  }
  return dots;
}
