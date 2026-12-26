import type { HousingDocument } from '@/entities/housing-notices/lib/housingDocuments';
import type { HousingBrief } from '@/entities/housing-notices/model/housingDetail';
import { AssessmentStatus } from '@/entities/housing-notices/model/housingNotice';

import HousingSourceLink from './HousingSourceLink';
import MatchGroupHeading from './MatchGroupHeading';

const MAX_ITEMS = 3;

type Props = {
  title?: string;
  items: HousingBrief['selfChecks'];
  documents: HousingDocument[];
};

/** 우리가 묻지 않아 비교하지 못한 신청 자격 */
export default function SelfCheckList({ title = '직접 확인할 조건', items, documents }: Props) {
  if (!items.length) return null;
  const shown = items.slice(0, MAX_ITEMS);
  return (
    <section aria-labelledby="self-check-heading" className="mb-3">
      <MatchGroupHeading
        id="self-check-heading"
        title={title}
        count={shown.length}
        status={AssessmentStatus.UNKNOWN}
      />
      <ul className="bg-hub-canvas mt-1 space-y-2.5 rounded-[0.875rem] px-4 py-3.5 text-sm leading-relaxed">
        {shown.map(({ title: name, text, source }, index) => (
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
