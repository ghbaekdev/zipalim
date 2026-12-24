import type { HousingDocument } from '@/entities/housing-notices/lib/housingDocuments';
import { housingSourceLink } from '@/entities/housing-notices/lib/housingSourceLink';
import type { HousingSource } from '@/entities/housing-notices/model/housingDetail';

type Props = {
  source: HousingSource;
  documents: HousingDocument[];
  /** 문장 끝에 붙이는 작은 쪽 번호. 줄 높이는 그대로 두고 누르는 자리만 44px로 넓힌다. */
  inline?: boolean;
};

const inlineClass =
  'bg-hub-line text-hub-muted hover:text-hub-ink relative inline-block max-w-full rounded-md px-1.5 align-[1px] text-xs leading-5 font-semibold wrap-anywhere after:absolute after:top-1/2 after:left-1/2 after:h-11 after:w-full after:min-w-11 after:-translate-1/2';

export default function HousingSourceLink({ source, documents, inline = false }: Props) {
  const link = housingSourceLink(source, documents);
  if (!link) return null;
  return (
    <a
      href={link.href}
      target="_blank"
      rel="noreferrer"
      title={link.title}
      aria-label={inline ? link.name : undefined}
      className={
        inline
          ? inlineClass
          : 'text-hub-subtle hover:text-hub-ink inline-flex min-h-11 items-center text-sm font-medium underline-offset-4 hover:underline'
      }
    >
      {inline ? link.shortLabel : link.label}
    </a>
  );
}
