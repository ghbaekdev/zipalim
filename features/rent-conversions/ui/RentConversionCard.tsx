import type { ReactNode } from 'react';

import DetailCard from '@/shared/ui/DetailCard';

import type { RentConversion, RentOpening } from '../model/rentConversion';
import { RENT_CONVERSION_SECTION, RentConversionKind } from '../model/rentConversion';
import RentCalculator from './RentCalculator';

type Props = {
  conversion: RentConversion;
  /** 전환 조건이 적힌 공고문 쪽 링크 */
  source?: ReactNode;
  /** 보는 사람의 유형이나 소득 구간에 맞춰 처음 고를 집 */
  opening?: RentOpening | null;
};

export default function RentConversionCard({ conversion, source, opening = null }: Props) {
  return (
    <DetailCard {...RENT_CONVERSION_SECTION} aside={source} nested>
      {conversion.kind === RentConversionKind.BLOCKED ? (
        <p className="text-hub-muted mt-2">이 공고는 보증금과 월세를 서로 바꿀 수 없어요.</p>
      ) : (
        <RentCalculator
          // 조건을 고치고 돌아오면 바뀐 유형의 집부터 다시 보여준다.
          key={`${opening?.placeName}:${opening?.unitKey}`}
          calculation={conversion}
          opening={opening}
        />
      )}
      {conversion.notes.length > 0 && (
        <ul className="text-hub-muted mt-3 list-disc space-y-1 pl-5 text-sm leading-relaxed">
          {conversion.notes.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      )}
    </DetailCard>
  );
}
