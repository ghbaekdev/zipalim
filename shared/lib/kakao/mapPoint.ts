import type { PinSize } from './clusterPoints';

export const MapPointTone = {
  DEFAULT: 'default',
  MUTED: 'muted',
  ACTIVE: 'active',
} as const;

export type MapPointTone = (typeof MapPointTone)[keyof typeof MapPointTone];

/** 핀 앞의 아이콘. 맞는 공고는 체크, 관심 공고는 별 */
export const MapPointMark = { MATCH: 'match', SAVED: 'saved' } as const;
export type MapPointMark = (typeof MapPointMark)[keyof typeof MapPointMark];

export type MapPoint = {
  id: string;
  position: { lat: number; lng: number };
  label: string;
  sublabel?: string;
  tone: MapPointTone;
  /** 있으면 파란 핀으로 그린다. */
  mark?: MapPointMark;
  /** 대략적인 위치. 점선 테두리로 그린다. */
  approximate?: boolean;
  /** 지나간 항목(접수 종료 공고 등). 강조되지 않은 동안 흐리게 그린다. */
  faded?: boolean;
  /** 화면 읽기 도구가 읽는 이름. 예: "브릭스 방배, 임대 9호" */
  accessibleName: string;
};

/** 글자 폭(px). 한글·한자는 글자 크기만큼, 나머지는 그 절반쯤이다. */
function textWidth(text: string, fontPx: number): number {
  let width = 0;
  for (const char of text)
    width += /[\u1100-\u11ff\u3130-\u318f\uac00-\ud7af\u4e00-\u9fff]/.test(char)
      ? fontPx
      : fontPx * 0.58;
  return width;
}

/** 아이콘과 글자 사이까지의 폭(px) */
const MARK_WIDTH = 17;

/** 말풍선 핀의 화면 크기 어림. 묶을지 정할 때만 쓰므로 조금 넉넉하게 잡는다. */
export function pinSize(point: MapPoint): PinSize {
  const label = textWidth(point.label, 13);
  const sublabel = point.sublabel ? 6 + textWidth(point.sublabel, 12) : 0;
  const mark = point.mark ? MARK_WIDTH : 0;
  return { width: Math.max(44, Math.ceil(label + sublabel + mark + 22)), height: 30 };
}
