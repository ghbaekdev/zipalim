// Muse는 해외에서 마이홈 파일을 받지 못한다. 정리할 마이홈 공고의 PDF를 Supabase Storage에 복사해 둔다.
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import path from 'node:path';

import { housingDocuments } from '../../entities/housing-notices/lib/housingDocuments.ts';
import { pendingHousingNotices } from '../../entities/housing-notices/lib/selectHousingQueue.ts';
import { readAttachment } from './document-files.mjs';
import { verifiedPdf } from './official-documents.mjs';
import { documentProvider, fetchDocument } from './provider-documents.mjs';

/** 이번 실행에서 확인한 원본이 있으면 그것을 쓰고, 없으면 공식 주소에서 다시 받는다. */
async function readOriginal(directory, { url, documentHash }) {
  let bytes;
  try {
    bytes = await readFile(path.join(directory, 'pdfs', documentHash, 'original.pdf'));
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    bytes = await readAttachment(await fetchDocument(url, 'myhome'));
  }
  if (createHash('sha256').update(bytes).digest('hex') !== documentHash)
    throw new Error('공식 파일이 확인한 원문과 달라요.');
  return bytes;
}

/**
 * 아직 정리하지 않은 마이홈 공고의 PDF를 복사하고 주소를 `pdfCopies`에 적는다.
 * 이름이 원본 해시라 같은 파일은 한 번만 올린다. 실패한 파일은 다음 실행에 다시 본다.
 */
export async function copyMyhomeDocuments(notices, { base, directory, now, readDetails, upload }) {
  const documentsOf = (notice) =>
    verifiedPdf(notice)
      ? housingDocuments(notice).filter(
          ({ format, url }) => format === 'pdf' && documentProvider(url) === 'myhome',
        )
      : [];
  const missing = (notice) =>
    documentsOf(notice).filter(({ documentHash }) => !notice.pdfCopies?.[documentHash]);
  const uncopied = notices.filter((notice) => missing(notice).length);
  if (!uncopied.length) return { copied: 0, failed: 0 };

  const pending = pendingHousingNotices({
    notices: uncopied,
    details: await readDetails(),
    rejections: [],
    now: now.getTime(),
  });
  let copied = 0;
  let failed = 0;
  for (const notice of pending) {
    for (const document of missing(notice)) {
      const file = `${document.documentHash}.pdf`;
      try {
        await upload(file, await readOriginal(directory, document));
        notice.pdfCopies = { ...notice.pdfCopies, [document.documentHash]: base + file };
        copied++;
      } catch (error) {
        failed++;
        console.warn(`${notice.slug} 원문 사본 저장 실패: ${error.message}`);
      }
    }
  }
  return { copied, failed };
}
