import type { ReactNode } from 'react';

import DetailCard from '@/shared/ui/DetailCard';

import type { RentConversion } from '../model/rentConversion';
import { RENT_CONVERSION_SECTION, RentConversionKind } from '../model/rentConversion';
import RentCalculator from './RentCalculator';

type Props = {
  conversion: RentConversion;
  /** 전환 조건이 적힌 공고문 쪽 링크 */
  source?: ReactNode;
  /** 다른 카드 안에 넣을 때 */
  nested?: boolean;
};

export default function RentConversionCard({ conversion, source, nested }: Props) {
  return (
    <DetailCard {...RENT_CONVERSION_SECTION} aside={source} nested={nested}>
      {conversion.kind === RentConversionKind.BLOCKED ? (
        <p className="text-hub-muted mt-2">이 공고는 보증금과 월세를 서로 바꿀 수 없어요.</p>
      ) : (
        <RentCalculator calculation={conversion} />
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
