import { ChevronRight } from 'lucide-react';

import type { PriceBasis, SupplyGroup } from '../model/homeFinder';
import { priceLabel } from '../model/homeFinder';

type Props = {
  groups: SupplyGroup[];
  basis: PriceBasis;
  onSelect: (id: string) => void;
};

/** 유형마다 고를 수 있는 단지 수와 최저 금액. 누르면 그 유형의 집을 보여준다. */
export default function SupplyPicker({ groups, basis, onSelect }: Props) {
  return (
    <ul className="mt-4 grid gap-2 sm:grid-cols-2">
      {groups.map(({ id, label, placeCount, minPriceKrw }) => (
        <li key={id}>
          <button
            type="button"
            onClick={() => onSelect(id)}
            className="bg-hub-filter-surface hover:bg-hub-filter-hover focus-visible:outline-ring flex min-h-16 w-full cursor-pointer items-center gap-2 rounded-2xl px-4 py-2.5 text-left focus-visible:outline-2 focus-visible:outline-offset-2 motion-safe:transition-colors"
          >
            <span className="min-w-0 flex-1">
              <span className="block font-bold">{label}</span>
              <span className="text-hub-muted block text-sm tabular-nums">
                {placeCount.toLocaleString('ko-KR')}개 단지
              </span>
            </span>
            {minPriceKrw !== null && (
              <span className="shrink-0 text-[0.9375rem] font-bold tabular-nums">
                {priceLabel(minPriceKrw, basis)}부터
              </span>
            )}
            <ChevronRight aria-hidden="true" className="text-hub-muted size-4.5 shrink-0" />
          </button>
        </li>
      ))}
    </ul>
  );
}
