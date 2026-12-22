import type { HousingSource } from '../model/housingDetail';
import type { HousingDocument } from './housingDocuments';

type LinkedDocument = Pick<HousingDocument, 'documentHash' | 'main' | 'title' | 'url'>;

/** 근거 링크. 주소는 결과가 아니라 수집한 공고의 원문 목록에서 찾고, 없으면 null이다. */
export function housingSourceLink(source: HousingSource, documents: LinkedDocument[]) {
  const document = documents.find(({ documentHash }) => documentHash === source.documentHash);
  if (!document) return null;
  return {
    href: source.page ? `${document.url}#page=${source.page}` : document.url,
    label: `${document.main ? '원문' : '별첨'} ${source.page ? `p.${source.page}` : source.sheet}`,
    title: document.main ? undefined : document.title,
  };
}
