import { readAttachment, verifyAttachment } from './document-files.mjs';
import { correctionPending, discoverLhPdf, lhPanId, lhRevision } from './lh-corrections.mjs';
import { discoverBoardPdf, documentProvider, fetchDocument } from './provider-documents.mjs';
import { portalReference, readLhApplicationStart } from './provider-notices.mjs';

const HWP_ONLY = 'HWP 공고문만 있어요.';
const HWP_UNCONVERTED = 'HWP 공고문을 PDF로 바꾸지 못했어요.';
export const verifiedPdf = (notice) => ['parsed', 'no_text'].includes(notice.pdfStatus);

async function loadLhDocument(notice, originalUrl) {
  let officialUrl = originalUrl;
  const verifiedLinks = [notice.resolvedOfficialUrl, notice.lhCorrectionUrl];
  const known = verifiedLinks.find((url) => lhPanId(url) && lhPanId(url) !== lhPanId(originalUrl));
  let html;
  try {
    html = await (await fetchDocument(officialUrl, 'lh')).text();
  } catch (error) {
    if (!known) throw error;
    html = '';
  }
  let attachment = discoverLhPdf(officialUrl, html);
  const seen = new Set([officialUrl]);
  const previous = new Map();
  if (
    known &&
    !attachment.cancelled &&
    (!attachment.correctionUrl ||
      notice.lhPreviousUrls?.some((url) => lhPanId(url) === lhPanId(attachment.correctionUrl)))
  )
    attachment.correctionUrl = known;
  while (attachment.correctionUrl && !attachment.cancelled) {
    if (seen.has(attachment.correctionUrl) || seen.size >= 5)
      return { officialUrl, attachment: { pdfUrl: null }, correctionPending: true };
    previous.set(officialUrl, attachment);
    officialUrl = attachment.correctionUrl;
    seen.add(officialUrl);
    try {
      html = await (await fetchDocument(officialUrl, 'lh')).text();
    } catch {
      return { officialUrl, attachment: { pdfUrl: null }, correctionPending: true };
    }
    attachment = discoverLhPdf(officialUrl, html);
  }
  const startsOn =
    notice.officialSource === 'lh' && readLhApplicationStart(html, notice.announceDate);
  if (seen.size > 1) {
    notice.startsOn = null;
    notice.endsOn = null;
  }
  if (startsOn && (!notice.endsOn || startsOn <= notice.endsOn)) notice.startsOn = startsOn;
  let previousPending = false;
  for (const url of notice.lhPreviousUrls ?? []) {
    if (seen.has(url)) continue;
    try {
      previous.set(url, discoverLhPdf(url, await (await fetchDocument(url, 'lh')).text()));
    } catch {
      previousPending = true;
    }
  }
  const previousAnnexes = [...previous].flatMap(([referer, document]) => {
    if (!document.pdfUrl) previousPending = true;
    return [
      ...(document.pdfUrl
        ? [{ title: '정정 전 공식 공고문', pdfUrl: document.pdfUrl, referer }]
        : []),
      ...(document.annexes ?? []).map((annex) => ({ ...annex, referer })),
    ];
  });
  return {
    officialUrl,
    attachment,
    correctionPending: seen.size > 1 || Boolean(notice.lhPreviousUrls?.length),
    previousPending,
    previousAnnexes,
    previousUrls: [...new Set([...(notice.lhPreviousUrls ?? []), ...previous.keys()])].sort(),
  };
}

/** 정정본만 있는 게시글에, 따로 올라온 원공고의 공고문을 붙인다. 찾지 못하면 그대로 보류한다. */
async function withSeparateOriginal(attachment, url) {
  const provider = documentProvider(url);
  if (!attachment.missingOriginal || !attachment.pdfUrl || !provider) return attachment;
  try {
    const original = discoverBoardPdf(
      url,
      await (await fetchDocument(url, provider)).text(),
      provider,
    );
    if (!original.pdfUrl || original.revisionLabel) return attachment;
    return {
      ...attachment,
      missingOriginal: false,
      annexes: [
        ...(attachment.annexes ?? []),
        { title: '정정 전 공식 공고문', pdfUrl: original.pdfUrl, referer: url },
      ],
    };
  } catch (error) {
    console.warn(`원공고 공고문 조회 실패: ${error.message}`);
    return attachment;
  }
}

async function loadBoardDocument(notice, provider, originalUrl) {
  const detail = notice.detailUrl?.replace(/^http:/, 'https:');
  const pages = new Set([...(documentProvider(detail) === provider ? [detail] : []), originalUrl]);
  let failed;
  let hwpFiles;
  for (const officialUrl of pages) {
    try {
      if (/\.pdf$/iu.test(new URL(officialUrl).pathname))
        return { officialUrl, attachment: { pdfUrl: officialUrl } };
      const html = await (await fetchDocument(officialUrl, provider)).text();
      const attachment = discoverBoardPdf(officialUrl, html, provider);
      hwpFiles ??= attachment.hwpFiles;
      if (notice.documentRevision?.startsWith(`${provider}:`) && !attachment.revisionLabel)
        continue;
      if (attachment.equivalentPdfUrls) {
        const [firstUrl, secondUrl] = attachment.equivalentPdfUrls;
        const [first, second] = await Promise.all(
          [firstUrl, secondUrl].map(async (url) =>
            readAttachment(await fetchDocument(url, provider, officialUrl)),
          ),
        );
        if (first.equals(second)) {
          return { officialUrl, attachment: { ...attachment, pdfUrl: firstUrl, pdfBytes: first } };
        }
      }
      if (attachment.pdfUrl || attachment.revisionLabel)
        return {
          officialUrl,
          attachment: await withSeparateOriginal(attachment, notice.correctedNoticeUrl),
        };
    } catch (error) {
      failed = error;
    }
  }
  if (failed) throw failed;
  return {
    officialUrl: originalUrl,
    attachment: { pdfUrl: null, hwpOnly: Boolean(hwpFiles), hwpFiles },
  };
}

async function loadOfficialDocument(notice) {
  const portal =
    !verifiedPdf(notice) && !notice.documentRevision ? portalReference(notice) : undefined;
  const urls = [notice.officialUrl, notice.resolvedOfficialUrl, notice.detailUrl, portal];
  let result;
  let failed;
  for (const url of new Set(urls.filter((value) => documentProvider(value)))) {
    const provider = documentProvider(url);
    const original = url.replace(/^http:/, 'https:');
    try {
      const found =
        provider === 'lh'
          ? await loadLhDocument(notice, original)
          : await loadBoardDocument(notice, provider, original);
      if (!result?.attachment.hwpOnly) result = { ...found, provider };
      if (
        found.attachment.pdfUrl ||
        found.attachment.cancelled ||
        found.correctionPending ||
        found.attachment.revisionLabel
      )
        return { ...found, provider };
    } catch (error) {
      failed = error;
    }
  }
  if (failed && !result) throw failed;
  return result;
}

/** HWP 공고문을 PDF로 바꿔 첫 파일을 본문, 나머지를 별첨으로 둔다. */
async function convertHwpNotices(files, provider, convert) {
  const documents = [];
  for (const { title, url, referer } of files) {
    const bytes = await readAttachment(await fetchDocument(url, provider, referer));
    documents.push({ title, pdfUrl: await convert(bytes) });
  }
  const [main, ...annexes] = documents;
  return { pdfUrl: main.pdfUrl, annexes };
}

export async function syncDocument(notice, directory, onRevision = () => {}, convertHwp) {
  const official = await loadOfficialDocument(notice);
  if (!official) return { pdfStatus: 'manual', pdfUrl: null, pdfHash: null };
  const {
    provider,
    officialUrl,
    correctionPending: corrected,
    previousPending,
    previousAnnexes = [],
    previousUrls,
  } = official;
  let { attachment } = official;
  let documentIssue = attachment.hwpOnly ? HWP_ONLY : undefined;
  const convertible =
    !attachment.pdfUrl && !attachment.cancelled && !corrected && !attachment.revisionLabel;
  if (convertible && attachment.hwpFiles?.length && convertHwp) {
    try {
      attachment = {
        ...attachment,
        ...(await convertHwpNotices(attachment.hwpFiles, provider, convertHwp)),
        converted: true,
      };
    } catch (error) {
      documentIssue = HWP_UNCONVERTED;
      console.warn(`${notice.slug} HWP 변환 실패: ${error.message}`);
    }
  }
  const pdfUrl = attachment.pdfUrl;
  const revision = corrected
    ? lhRevision(officialUrl)
    : attachment.revisionLabel
      ? `${provider}:${attachment.revisionLabel}`
      : notice.documentRevision;
  if (revision && revision !== notice.documentRevision)
    await onRevision(correctionPending(officialUrl, revision));
  if (!pdfUrl || attachment.cancelled) {
    const pdfStatus = attachment.cancelled
      ? 'cancelled'
      : corrected || attachment.revisionLabel || notice.pdfStatus === 'correction_pending'
        ? 'correction_pending'
        : 'unavailable';
    return {
      pdfStatus,
      pdfUrl,
      pdfHash: null,
      pdfAnnexes: [],
      pdfAnnexPending: false,
      pdfConverted: undefined,
      documentIssue,
      resolvedOfficialUrl: officialUrl,
      ...(revision && { documentRevision: revision }),
    };
  }
  let main;
  try {
    main = await verifyAttachment(
      directory,
      attachment,
      provider,
      officialUrl,
      !verifiedPdf(notice),
    );
  } catch (error) {
    if (corrected || attachment.revisionLabel) return correctionPending(officialUrl, revision);
    throw error;
  }
  const { hash } = main;
  const sameVersion = hash === notice.pdfHash && revision === notice.documentRevision;
  const cachedOriginal =
    previousPending &&
    sameVersion &&
    !notice.pdfOriginalPending &&
    notice.pdfAnnexes?.some(({ title }) => title === '정정 전 공식 공고문');
  const pdfAnnexes = cachedOriginal ? [...notice.pdfAnnexes] : [];
  let pdfAnnexPending = Boolean((previousPending && !cachedOriginal) || attachment.missingOriginal);
  let pdfOriginalPending = pdfAnnexPending;
  for (const { referer, ...annex } of [...(attachment.annexes ?? []), ...previousAnnexes]) {
    try {
      const { hash: pdfHash, pageCount } = await verifyAttachment(
        directory,
        annex,
        provider,
        referer ?? officialUrl,
        main.linked,
      );
      if (pdfHash !== hash && !pdfAnnexes.some((item) => item.pdfHash === pdfHash))
        pdfAnnexes.push({ ...annex, pdfHash, pageCount });
    } catch (error) {
      const prior =
        hash === notice.pdfHash && revision === notice.documentRevision
          ? notice.pdfAnnexes?.find(({ pdfUrl }) => pdfUrl === annex.pdfUrl)
          : undefined;
      if (prior && !pdfAnnexes.some(({ pdfHash }) => pdfHash === prior.pdfHash))
        pdfAnnexes.push(prior);
      if (!prior) pdfAnnexPending = true;
      if (!prior && annex.title === '정정 전 공식 공고문') pdfOriginalPending = true;
      console.warn(`${notice.slug} 별첨 수집 실패: ${error.message}`);
    }
  }
  return {
    pdfStatus: main.linked ? 'linked' : main.textPages ? 'parsed' : 'no_text',
    documentIssue: undefined,
    pdfConverted: attachment.converted || undefined,
    pdfUrl,
    pdfHash: hash,
    pdfPageCount: main.pageCount,
    pdfAnnexes,
    pdfAnnexPending,
    pdfOriginalPending,
    ...(previousUrls?.length && { lhPreviousUrls: previousUrls }),
    resolvedOfficialUrl: officialUrl,
    ...(revision && { documentRevision: revision }),
  };
}
