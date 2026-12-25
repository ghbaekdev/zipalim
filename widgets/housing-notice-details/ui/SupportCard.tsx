import { formatKrw } from '@/entities/housing-notices/lib/formatHousingFacts';
import type { HousingDocument } from '@/entities/housing-notices/lib/housingDocuments';
import type { HousingSupport } from '@/entities/housing-notices/model/housingDetail';

import HousingSourceLink from './HousingSourceLink';

type Props = {
  /** 하나 이상 */
  support: HousingSupport[];
  documents: HousingDocument[];
};

/** 집을 직접 구하는 공고에서 조건마다 보증금을 얼마나 지원하는지 */
export default function SupportCard({ support, documents }: Props) {
  return (
    <ul className="grid gap-2.5 sm:grid-cols-2">
      {support.map(({ ratePercent, maxKrw, note, source }, index) => (
        <li key={index} className="bg-hub-canvas rounded-2xl p-4 leading-relaxed tabular-nums">
          <p className="font-bold">{note}</p>
          <dl className="mt-1.5 grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-0.5">
            {ratePercent !== null && (
              <>
                <dt className="text-hub-muted">지원 비율</dt>
                <dd className="font-semibold">{ratePercent}%</dd>
              </>
            )}
            {maxKrw !== null && (
              <>
                <dt className="text-hub-muted">최대 지원금</dt>
                <dd className="font-semibold">{formatKrw(maxKrw)}</dd>
              </>
            )}
          </dl>
          <HousingSourceLink source={source} documents={documents} />
        </li>
      ))}
    </ul>
  );
}
