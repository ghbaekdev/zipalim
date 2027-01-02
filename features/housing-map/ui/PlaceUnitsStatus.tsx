import Button from '@/shared/ui/Button';
import Skeleton from '@/shared/ui/Skeleton';

import type { PlaceUnitsState } from '../model/types';

type Props = { units: PlaceUnitsState; rows: number };

/** 주택형별 금액을 기다리거나 받지 못했을 때. 받았으면 그리지 않는다. */
export default function PlaceUnitsStatus({ units: { loading, failed, retry }, rows }: Props) {
  if (loading) {
    return (
      <div className="bg-hub-canvas grid gap-4 rounded-2xl p-4">
        <p role="status" className="sr-only">
          주택형별 금액을 불러오는 중이에요.
        </p>
        {Array.from({ length: rows }, (_, index) => (
          <div key={index} className="grid gap-1.5">
            <Skeleton className="h-4 w-2/5" />
            <Skeleton className="h-5 w-3/5" />
          </div>
        ))}
      </div>
    );
  }
  if (!failed) return null;
  return (
    <div
      role="status"
      className="bg-hub-canvas flex items-center justify-between gap-3 rounded-2xl px-4 py-2 text-sm"
    >
      <p>주택형별 금액을 불러오지 못했어요.</p>
      <Button
        type="button"
        onClick={retry}
        className="text-hub-blue-ink min-h-11 shrink-0 cursor-pointer rounded-xl px-2 font-bold"
      >
        다시 시도
      </Button>
    </div>
  );
}
