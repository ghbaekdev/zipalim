import type { HousingDocument } from '@/entities/housing-notices/lib/housingDocuments';
import type { HousingBlock, HousingSection } from '@/entities/housing-notices/model/housingDetail';

import { sameSource } from '../lib/sameSource';
import DetailBlock from './DetailBlock';
import HousingSourceLink from './HousingSourceLink';

type Props = {
  section: Pick<HousingSection, 'title' | 'source'>;
  /** 섹션의 블록 전부나 일부 */
  blocks: HousingBlock[];
  documents: HousingDocument[];
  /** 지난 일정을 접을 때 견줄 한국 날짜 YYYY-MM-DD. 접지 않으면 비운다. */
  today?: string;
};

/** 섹션 본문. 섹션과 다른 쪽에서 온 블록에는 그 쪽 링크를 붙인다. */
export default function SectionBlocks({ section, blocks, documents, today }: Props) {
  return (
    <div className="space-y-4">
      {blocks.map((block, index) => (
        <div key={index}>
          <DetailBlock block={block} label={section.title} today={today} />
          {block.source && !sameSource(block.source, section.source) && (
            <HousingSourceLink source={block.source} documents={documents} />
          )}
        </div>
      ))}
    </div>
  );
}
