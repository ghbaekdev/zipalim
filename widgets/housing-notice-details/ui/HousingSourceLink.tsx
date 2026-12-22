import type { HousingDocument } from '@/entities/housing-notices/lib/housingDocuments';
import { housingSourceLink } from '@/entities/housing-notices/lib/housingSourceLink';
import type { HousingSource } from '@/entities/housing-notices/model/housingDetail';

type Props = { source: HousingSource; documents: HousingDocument[] };

export default function HousingSourceLink({ source, documents }: Props) {
  const link = housingSourceLink(source, documents);
  if (!link) return null;
  return (
    <a
      href={link.href}
      target="_blank"
      rel="noreferrer"
      title={link.title}
      className="text-hub-subtle hover:text-hub-ink inline-flex min-h-11 items-center text-sm font-medium underline-offset-4 hover:underline"
    >
      {link.label}
    </a>
  );
}
