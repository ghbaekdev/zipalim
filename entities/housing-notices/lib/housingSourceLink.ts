import type { HousingSource } from '../model/housingDetail';
import type { HousingDocument } from './housingDocuments';

type LinkedDocument = Pick<HousingDocument, 'documentHash' | 'main' | 'title' | 'url'>;

/** 근거 링크. 주소는 결과가 아니라 수집한 공고의 원문 목록에서 찾고, 없으면 null이다. */
export function housingSourceLink(source: HousingSource, documents: LinkedDocument[]) {
  const document = documents.find(({ documentHash }) => documentHash === source.documentHash);
  if (!document) return null;
  const { page, sheet } = source;
  const kind = document.main ? '원문' : '별첨';
  const label = `${kind} ${page ? `p.${page}` : sheet}`;
  return {
    href: page ? `${document.url}#page=${page}` : document.url,
    label,
    /** 문장 끝에 붙일 때. 공고문의 쪽이면 'p.3'만 쓴다. */
    shortLabel: document.main && page ? `p.${page}` : label,
    /** shortLabel을 대신 읽어 줄 이름. 보이는 글자를 그대로 담는다. */
    name: page ? `${label} 열기` : `${label} 시트 열기`,
    title: document.main ? undefined : document.title,
  };
}
