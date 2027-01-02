import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { readJson, writeAtomic } from './json-files.mjs';
import { documentProvider, fetchDocument } from './provider-documents.mjs';

const MAX_ATTACHMENT_BYTES = 32 * 1024 * 1024;

export async function processPdf(directory, bytes, parse) {
  if (bytes.subarray(0, 5).toString() !== '%PDF-') throw new Error('Attachment is not a PDF');
  return cacheText(directory, bytes, parse, 'pdf');
}

/** 원문과 쪽별 글자를 문서 해시로 보관한다. 같은 파일은 다시 읽지 않는다. */
async function cacheText(directory, bytes, parse, extension) {
  const hash = createHash('sha256').update(bytes).digest('hex');
  const folder = path.join(directory, 'pdfs', hash);
  const original = path.join(folder, `original.${extension}`);
  const text = path.join(folder, 'text.json');
  await mkdir(folder, { recursive: true });
  const saved = await readJson(text, null);
  if (saved) return { hash, result: saved };
  await writeAtomic(original, bytes);
  const result = await parse(original);
  await writeAtomic(text, JSON.stringify(result));
  return { hash, result };
}

/** 공고가 가리키는 원문의 글자. 캐시에 없으면 공식 주소에서 다시 받는다. */
export async function readDocumentText(directory, notice, document) {
  const saved = await readJson(
    path.join(directory, 'pdfs', document.documentHash, 'text.json'),
    null,
  );
  if (saved) return saved;
  const referer = notice.resolvedOfficialUrl ?? notice.officialUrl;
  const bytes = await readAttachment(
    await fetchDocument(document.url, documentProvider(referer), referer),
  );
  const { hash, result } = await cacheText(directory, bytes, readDocument, document.format);
  if (hash !== document.documentHash) throw new Error('공식 파일이 바뀌었거나 해시가 없어요.');
  return result;
}

/** 파일을 받아 해시와 쪽수를 확인한다. 받을 수 없으면 주소와 크기로 버전을 정한다. */
export async function verifyAttachment(directory, file, provider, referer, allowLink) {
  const { pdfUrl, pdfBytes, format = 'pdf' } = file;
  let bytes = pdfBytes;
  try {
    bytes ??= await readAttachment(await fetchDocument(pdfUrl, provider, referer));
  } catch (error) {
    if (!allowLink && !(error instanceof AttachmentTooLarge)) throw error;
    const size = await fetchDocument(pdfUrl, provider, referer, 'HEAD')
      .then((response) => Number(response.headers.get('content-length')))
      .catch(() => 0);
    if (!size) throw error;
    const hash = createHash('sha256').update(`${pdfUrl}|${size}`).digest('hex');
    return { hash, linked: true, pageCount: null };
  }
  const { hash, result } =
    format === 'xlsx'
      ? await cacheText(directory, bytes, readDocument, format)
      : await processPdf(directory, bytes, readDocument);
  return { hash, pageCount: result.pageCount ?? null, textPages: result.textPages };
}

class AttachmentTooLarge extends Error {
  message = '공식 첨부 파일 용량 한도 초과';
}

export async function readAttachment(response) {
  const max = MAX_ATTACHMENT_BYTES;
  if (Number(response.headers.get('content-length')) > max) throw new AttachmentTooLarge();
  const chunks = [];
  let total = 0;
  for await (const chunk of response.body) {
    total += chunk.length;
    if (total > max) throw new AttachmentTooLarge();
    chunks.push(chunk);
  }
  return Buffer.concat(chunks, total);
}

/** 원문은 외부 파일이라 인증키가 든 환경 변수를 넘기지 않는다. LD_LIBRARY_PATH는 GitHub Actions의 Python이 쓴다. */
export function readDocument(filename) {
  return new Promise((resolve, reject) => {
    const parser = fileURLToPath(new URL('./parse-pdf.py', import.meta.url));
    const { PATH, HOME, LANG, TMPDIR, LD_LIBRARY_PATH } = process.env;
    const child = spawn(process.env.MYHOME_PYTHON || 'python3', [parser, filename], {
      env: { PATH, HOME, LANG, TMPDIR, LD_LIBRARY_PATH },
      signal: AbortSignal.timeout(180_000),
      stdio: ['ignore', 'pipe', 'ignore'],
    });
    const chunks = [];
    child.stdout.on('data', (chunk) => chunks.push(chunk));
    child.once('error', reject);
    child.once('close', (code) => {
      if (code !== 0) {
        reject(new Error('문서 파싱 실패. Python 의존성과 원본 파일을 확인하세요.'));
        return;
      }
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch (error) {
        reject(error);
      }
    });
  });
}
