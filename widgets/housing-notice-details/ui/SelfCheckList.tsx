import type { HousingDocument } from '@/entities/housing-notices/lib/housingDocuments';
import type { HousingBrief } from '@/entities/housing-notices/model/housingDetail';

import HousingSourceLink from './HousingSourceLink';

const MAX_ITEMS = 3;

type Props = {
  title?: string;
  items: HousingBrief['selfChecks'];
  documents: HousingDocument[];
};

/** 우리가 묻지 않아 비교하지 못한 신청 자격 */
export default function SelfCheckList({
  title = '이 조건은 직접 확인해 주세요',
  items,
  documents,
}: Props) {
  if (!items.length) return null;
  return (
    <section
      aria-labelledby="self-check-heading"
      className="bg-hub-canvas mt-2 mb-3 rounded-[0.875rem] px-4 py-3.5 text-sm leading-relaxed"
    >
      <h3 id="self-check-heading" className="font-bold">
        {title}
      </h3>
      <ul className="mt-2 space-y-2.5">
        {items.slice(0, MAX_ITEMS).map(({ title: name, text, source }, index) => (
          <li key={index}>
            <p className="font-bold">{name}</p>
            <p className="text-hub-muted">
              {text} <HousingSourceLink inline source={source} documents={documents} />
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
