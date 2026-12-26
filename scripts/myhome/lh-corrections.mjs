import { fetchDocument, hwpNotices } from './provider-documents.mjs';
import { sameRecruitment } from './provider-notices.mjs';

const LH = 'https://apply.lh.or.kr';

export function discoverLhPdf(publicUrl, html) {
  const url = new URL(publicUrl);
  const currentId = html.match(/\bvar currPanId\s*=\s*['"](\d+)['"]/)?.[1];
  const currentKind = html.match(/\bvar currPanKdCd\s*=\s*['"](\d+)['"]/)?.[1];
  const needsCorrection =
    currentId && currentId !== url.searchParams.get('panId') && currentKind === '02';
  const correction = new URL(url);
  if (needsCorrection) {
    correction.searchParams.set('panId', currentId);
    correction.searchParams.set('panKdCd', currentKind);
  }
  const files = [
    ...html.matchAll(
      /<a\b[^>]*href=["']javascript:fileDownLoad\(['"](\d+)['"]\);?["'][^>]*>([^<]+\.(pdf|xlsx))\s*<\/a>/gi,
    ),
  ];
  const official = files.filter(
    ([, , name, extension]) =>
      extension.toLowerCase() === 'pdf' && /(?:모집\s*공고|공고문)/.test(name),
  );
  const corrected = official.filter(([, , name]) => /(?:정정|수정)/.test(name));
  const candidates = corrected.length ? corrected : official;
  const annexes = files
    .filter((file) => !official.includes(file))
    .filter(([, , name]) =>
      /주택[\s_]*(?:공급[\s_]*)?(?:내역|목록|리스트)|임대[\s_]*조건|공급[\s_]*(?:대상|가격)/u.test(
        name,
      ),
    )
    .map(([, id, title, extension]) => ({
      title: title.trim(),
      pdfUrl: `${LH}/lhapply/lhFile.do?fileid=${id}`,
      ...(extension.toLowerCase() === 'xlsx' ? { format: 'xlsx' } : {}),
    }));
  const hwpFiles = official.length
    ? []
    : hwpNotices(
        [...html.matchAll(/<a\b[^>]*fileDownLoad\(['"](\d+)['"]\)[^>]*>([^<]+)<\/a>/gi)].map(
          ([, id, title]) => ({ title, url: `${LH}/lhapply/lhFile.do?fileid=${id}` }),
        ),
        publicUrl,
      );
  return {
    ...(hwpFiles.length && { hwpOnly: true, hwpFiles }),
    correctionUrl: needsCorrection ? correction.href : null,
    cancelled: currentKind === '03',
    pdfUrl: candidates.length === 1 ? `${LH}/lhapply/lhFile.do?fileid=${candidates[0][1]}` : null,
    ...(annexes.length ? { annexes } : {}),
  };
}

export function lhPanId(value) {
  const url = value && new URL(value);
  if (url?.hostname !== 'apply.lh.or.kr') return null;
  return (
    url.searchParams.get('panId') ?? url.searchParams.get('gv_param')?.match(/\bPAN_ID:(\d+)/i)?.[1]
  );
}

export function lhRevision(url) {
  return `lh:${lhPanId(url)}`;
}

export function correctionPending(url, revision = lhRevision(url)) {
  return {
    documentRevision: revision,
    pdfStatus: 'correction_pending',
    pdfUrl: null,
    pdfHash: null,
    pdfPageCount: undefined,
    pdfConverted: undefined,
    documentIssue: undefined,
    pdfAnnexes: [],
    pdfAnnexPending: false,
    resolvedOfficialUrl: url,
    checkedAt: undefined,
    documentFailedAt: undefined,
    scheduleCheckedAt: undefined,
    housingCostOptions: undefined,
  };
}

/** 정정본 주소. LH 목록에서 내려간 원공고는 원문을 확인할 때 따라간 주소로 안다. */
function lhCorrection(notice) {
  if (notice.lhCorrectionUrl) return notice.lhCorrectionUrl;
  const { resolvedOfficialUrl: url, documentRevision } = notice;
  return lhPanId(url) && documentRevision === lhRevision(url) ? url : undefined;
}

export async function consolidateLhCorrections(notices, touched) {
  const byId = new Map();
  for (const notice of notices) {
    const id = lhPanId(notice.officialUrl);
    if (!id) continue;
    if (!byId.has(id)) byId.set(id, []);
    byId.get(id).push(notice);
  }
  const candidates = [...byId.values()].filter((group) =>
    group.some((notice) => touched.has(notice.slug) && notice.noticeStatus === '정정공고중'),
  );
  for (let offset = 0; offset < candidates.length; offset += 5) {
    await Promise.all(
      candidates.slice(offset, offset + 5).map(async (group) => {
        const url = group[0].officialUrl.replace(/^http:/, 'https:');
        try {
          const html = await (await fetchDocument(url, 'lh')).text();
          const { correctionUrl, cancelled } = discoverLhPdf(url, html);
          // A temporary error or an unexpected detail page must not erase a verified relationship.
          for (const notice of group) {
            if (cancelled)
              Object.assign(notice, correctionPending(url), { pdfStatus: 'cancelled' });
            if (correctionUrl) notice.lhCorrectionUrl = correctionUrl;
          }
        } catch (error) {
          console.warn(`${group[0].slug} LH 정정 연결 조회 실패: ${error.message}`);
        }
      }),
    );
  }

  const links = new Map();
  for (const notice of notices) {
    const id = lhPanId(notice.officialUrl);
    const correction = lhCorrection(notice);
    const targetId = lhPanId(correction);
    if (!targetId || id === targetId) continue;
    const targets = (byId.get(targetId) ?? []).filter((target) => !target.duplicateOf);
    const matching = targets.filter((target) => sameRecruitment(notice, target));
    const target =
      matching.length === 1
        ? matching[0]
        : byId.get(id)?.length === 1 && targets.length === 1
          ? targets[0]
          : undefined;
    if (target && !notice.duplicateOf) links.set(notice.slug, target);
    if (!target && !notice.duplicateOf && notice.documentRevision !== lhRevision(correction))
      Object.assign(notice, correctionPending(correction));
  }
  const ancestors = new Map();
  for (const notice of notices) {
    let target = links.get(notice.slug);
    const seen = new Set([notice.slug]);
    while (target && !seen.has(target.slug)) {
      const next = links.get(target.slug);
      if (!next) {
        notice.duplicateOf = target.slug;
        if (!ancestors.has(target)) ancestors.set(target, []);
        ancestors.get(target).push(notice);
        break;
      }
      seen.add(target.slug);
      target = next;
    }
  }
  for (const [target, sources] of ancestors) {
    const original = sources.sort(
      (a, b) =>
        (a.announceDate ?? '').localeCompare(b.announceDate ?? '') || a.slug.localeCompare(b.slug),
    )[0];
    target.recruitmentId = target.recruitmentId ?? original.recruitmentId ?? original.slug;
    target.lhPreviousUrls = [...new Set(sources.map(({ officialUrl }) => officialUrl))].sort();
    const aliases = new Map((target.aliases ?? []).map((alias) => [alias.slug, alias]));
    for (const source of sources) {
      aliases.set(source.slug, { slug: source.slug, officialUrl: source.officialUrl });
      for (const alias of source.aliases ?? []) aliases.set(alias.slug, alias);
    }
    target.aliases = [...aliases.values()];
    if (
      target.pdfStatus !== 'cancelled' &&
      target.documentRevision !== lhRevision(target.officialUrl)
    ) {
      Object.assign(target, correctionPending(target.officialUrl));
      touched.add(target.slug);
    }
  }
}
