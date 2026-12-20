import type { MyhomeCatalogItem } from '../model/myhomeCatalog';
import { MyhomePdfStatus } from '../model/myhomeCatalog.ts';

export type HousingDocument = {
  title: string;
  main: boolean;
  format: 'pdf' | 'xlsx';
  url: string;
  documentHash: string;
  /** 엑셀이거나 쪽수를 확인하지 못했으면 null */
  pageCount: number | null;
};

const readyStatuses: MyhomePdfStatus[] = [
  MyhomePdfStatus.PARSED,
  MyhomePdfStatus.NO_TEXT,
  MyhomePdfStatus.LINKED,
];

/** 공고문과 별첨. 원문이 확정되지 않은 공고는 빈 배열이다. */
export function housingDocuments(notice: MyhomeCatalogItem): HousingDocument[] {
  if (
    !notice.pdfUrl ||
    !notice.pdfHash ||
    !readyStatuses.includes(notice.pdfStatus) ||
    notice.duplicateOf ||
    notice.pdfAnnexPending ||
    notice.pdfOriginalPending
  )
    return [];
  return [
    {
      title: notice.title,
      main: true,
      format: 'pdf',
      url: notice.pdfUrl,
      documentHash: notice.pdfHash,
      pageCount: notice.pdfPageCount ?? null,
    },
    ...(notice.pdfAnnexes ?? []).map((annex) => ({
      title: annex.title ?? '별첨',
      main: false,
      format: annex.format === 'xlsx' ? ('xlsx' as const) : ('pdf' as const),
      url: annex.pdfUrl,
      documentHash: annex.pdfHash,
      pageCount: annex.pageCount ?? null,
    })),
  ];
}

/** Muse가 내려받을 문서. 사본이 있으면 공식 주소 대신 사본 주소를 준다. */
export function downloadableHousingDocuments(notice: MyhomeCatalogItem): HousingDocument[] {
  return housingDocuments(notice).map((document) => ({
    ...document,
    url: notice.pdfCopies?.[document.documentHash] ?? document.url,
  }));
}

/** 본문·별첨 내용이나 정정본이 바뀌면 달라지는 값. 원문이 확정되지 않았으면 null */
export function housingDocumentVersion(notice: MyhomeCatalogItem): string | null {
  const [main, ...annexes] = housingDocuments(notice);
  if (!main) return null;
  return JSON.stringify([
    main.documentHash,
    [...new Set(annexes.map(({ documentHash }) => documentHash))].sort(),
    notice.documentRevision ?? null,
  ]);
}
