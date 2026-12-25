import { load } from 'cheerio';

const documentOrigins = {
  lh: ['https://apply.lh.or.kr'],
  sh: ['https://www.i-sh.co.kr', 'https://i-sh.co.kr'],
  gh: ['https://www.gh.or.kr', 'https://gh.or.kr', 'https://apply.gh.or.kr'],
  soco: ['https://soco.seoul.go.kr'],
  applyhome: ['https://www.applyhome.co.kr', 'https://static.applyhome.co.kr'],
  myhome: ['https://www.myhome.go.kr', 'https://myhome.go.kr', 'https://m.myhome.go.kr'],
};

export function documentProvider(value) {
  if (!URL.canParse(value)) return undefined;
  const url = new URL(value);
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) return undefined;
  url.protocol = 'https:';
  return Object.keys(documentOrigins).find((provider) =>
    documentOrigins[provider]?.includes(url.origin),
  );
}

/** HWP 공고문을 바꾼 PDF를 두는 Supabase Storage 공개 주소. 설정이 없으면 null */
export function convertedDocumentBase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  return url ? new URL('/storage/v1/object/public/housing-documents/', url).href : null;
}

function allowedAddress(url, provider, attachment) {
  const converted = convertedDocumentBase();
  return (
    !url.username &&
    !url.password &&
    (documentOrigins[provider]?.includes(url.origin) ||
      (attachment && provider === 'gh' && url.origin === 'https://apply-cdn.gh.or.kr') ||
      Boolean(attachment && converted && url.href.startsWith(converted)))
  );
}

/** 마이홈은 해외 서버(GitHub Actions)에서 열리지 않아 서울 리전의 사이트가 대신 받는다. */
function relayRequest(address) {
  const token = process.env.HOUSING_MUSE_TOKEN?.trim();
  if (!token) throw new Error('마이홈을 대신 받으려면 HOUSING_MUSE_TOKEN이 필요합니다.');
  const url = new URL(process.env.MYHOME_RELAY_URL);
  url.searchParams.set('url', address.href);
  return { url, headers: { authorization: `Bearer ${token}` } };
}

export async function fetchDocument(value, provider, referer, method = 'GET') {
  let address = new URL(value);
  for (let hop = 0; hop < 4; hop++) {
    if (!allowedAddress(address, provider, Boolean(referer)))
      throw new Error('공식 문서 주소가 허용된 출처가 아닙니다.');
    const relay =
      provider === 'myhome' && process.env.MYHOME_RELAY_URL ? relayRequest(address) : undefined;
    const response = await fetch(relay?.url ?? address, {
      method,
      headers: relay?.headers ?? {
        'user-agent': 'Mozilla/5.0',
        ...(referer && { referer }),
      },
      signal: AbortSignal.timeout(25_000),
      redirect: 'manual',
    });
    if (![301, 302, 303, 307, 308].includes(response.status)) {
      if (!response.ok) throw new Error(`공식 문서 HTTP ${response.status}`);
      return response;
    }
    const location = response.headers.get('location');
    await response.body?.cancel();
    if (!location) throw new Error('공식 문서 리디렉션 주소 없음');
    address = new URL(location, address);
  }
  throw new Error('공식 문서 리디렉션 횟수 초과');
}

function shFiles($, page) {
  const sequence = page.searchParams.get('seq');
  const data = $('script')
    .toArray()
    .map(
      (script) =>
        $(script)
          .text()
          .match(/\binitParam\.downList\s*=\s*(\[[\s\S]*?\])\s*;/)?.[1],
    )
    .find(Boolean);
  if (!data || !/^\d+$/.test(sequence ?? '')) return [];
  return JSON.parse(data).flatMap(({ brdId, seq, fileTp, fileSeq, oriFileNm }) => {
    if (
      String(seq) !== sequence ||
      !/^[\da-z]+$/i.test(brdId ?? '') ||
      !/^[A-Z]$/.test(fileTp ?? '') ||
      !/^\d+$/.test(fileSeq ?? '') ||
      typeof oriFileNm !== 'string'
    )
      return [];
    const url = new URL('/main/com/file/innoFD.do', page);
    url.search = new URLSearchParams({ brdId, seq, fileTp, fileSeq });
    return [{ title: oriFileNm, url }];
  });
}

function linkedFiles($, page, provider) {
  return $('a[href]')
    .toArray()
    .flatMap((link) => {
      const anchor = $(link);
      const href = anchor.attr('href');
      const myhomeFile =
        provider === 'myhome' &&
        href.match(/^javascript:fnDownFile\(['"](\w+)['"],\s*['"](\d+)['"]\)\s*;?$/u);
      if (!myhomeFile && !URL.canParse(href, page)) return [];
      const url = new URL(myhomeFile ? '/hws/com/fms/cvplFileDownload.do' : href, page);
      if (myhomeFile)
        url.search = new URLSearchParams({ atchFileId: myhomeFile[1], fileSn: myhomeFile[2] });
      if (!allowedAddress(url, provider, true)) return [];
      const ghBoard =
        url.pathname === page.pathname &&
        url.searchParams.get('mode') === 'download' &&
        /^\d+$/.test(url.searchParams.get('attachNo') ?? '') &&
        url.searchParams.get('articleNo') === page.searchParams.get('articleNo') &&
        Boolean(page.searchParams.get('articleNo'));
      const ghApplication =
        /\/selectFileDown\.do$/i.test(url.pathname) &&
        url.searchParams.get('pbancNo') === page.searchParams.get('pbancNo') &&
        Boolean(page.searchParams.get('pbancNo'));
      const socoFile =
        provider === 'soco' &&
        url.pathname === '/coHouse/cmmn/file/fileDown.do' &&
        /^\w+$/.test(url.searchParams.get('atchFileId') ?? '') &&
        /^\d+$/.test(url.searchParams.get('fileSn') ?? '');
      const applyhomeFile =
        provider === 'applyhome' &&
        url.pathname === '/ai/aia/getAtchmnfl.do' &&
        url.searchParams.get('pblancNo') === page.searchParams.get('pblancNo') &&
        Boolean(page.searchParams.get('pblancNo'));
      if (
        !myhomeFile &&
        !socoFile &&
        !applyhomeFile &&
        !/\.(?:pdf|xlsx|hwpx?)$/i.test(url.pathname) &&
        !(provider === 'gh' && (ghBoard || ghApplication))
      )
        return [];
      const title = (anchor.attr('download') || anchor.text())
        .replace(/\s+/g, ' ')
        .replace(/\s*\(\s*[\d,]+(?:\.\d+)?\s*(?:byte|[kmg]b)\s*\)\s*$/i, '')
        .trim();
      return [
        {
          title,
          url,
          // 청약홈은 링크에 파일 이름이 없고 공고문은 늘 PDF다.
          ...(applyhomeFile && { format: 'pdf' }),
          officialBody: Boolean(
            myhomeFile && /공고문/u.test(anchor.closest('tr').find('th').first().text()),
          ),
        },
      ];
    });
}

const isHwpNotice = (title) => /공고.*\.hwpx?$/iu.test(title.trim());

/** 링크 글자에서 버튼 이름과 확장자를 뺀 공고문 이름 */
const noticeName = (title) =>
  title
    .trim()
    .replace(/^다운로드\s*/u, '')
    .replace(/\.(?:hwpx?|pdf)$/iu, '');

/** PDF로 바꿀 HWP 공고문. 정정본이 있으면 정정본만 쓴다. */
export function hwpNotices(files, referer) {
  const notices = new Map();
  for (const { title, url } of files) {
    if (!isHwpNotice(title)) continue;
    notices.set(String(url), { title: noticeName(title), url: String(url), referer });
  }
  const corrected = [...notices.values()].filter(({ title }) => /정정|수정/u.test(title));
  return corrected.length ? corrected : [...notices.values()];
}

export function discoverBoardPdf(value, html, provider) {
  const page = new URL(value);
  const $ = load(html);
  const rawFiles = [
    ...(provider === 'sh' ? shFiles($, page) : []),
    ...linkedFiles($, page, provider),
  ];
  const filesByUrl = new Map();
  for (const { title, url, officialBody, format: knownFormat } of rawFiles) {
    const filenameFormat = title.match(/\.(pdf|xlsx)$/i)?.[1];
    const format = (
      filenameFormat ??
      url.pathname.match(/\.(pdf|xlsx)$/i)?.[1] ??
      knownFormat
    )?.toLowerCase();
    if (!format) continue;
    const existing = filesByUrl.get(url.href);
    if (existing && !filenameFormat && existing.title) continue;
    filesByUrl.set(url.href, { title, pdfUrl: url.href, format, officialBody });
  }
  const files = [...filesByUrl.values()];
  const housingList = /주택[\s_]*(?:내역|목록|리스트|현황)|임대[\s_]*조건/u;
  const main = files.filter(
    ({ title, format, officialBody }) =>
      format === 'pdf' &&
      (officialBody || /모집[\s_]*공고|공고문/.test(title)) &&
      !housingList.test(title) &&
      !/요약|서식|작성[\s_]*예시|신청[\s_]*안내|포스터/.test(title),
  );
  const corrected = main.filter(({ title }) => /정정|수정/.test(title));
  const candidates = corrected.length ? corrected : main;
  const originals = main.filter((file) => !corrected.includes(file));
  // GH는 한 게시글에 단지별 공고문을 따로 올린다. 정정본과 원본이 섞이면 짝을 알 수 없어 보류한다.
  const perComplex =
    provider === 'gh' &&
    candidates.length > 1 &&
    candidates.length === main.length &&
    new Set(candidates.map(({ title }) => title)).size === candidates.length;
  const annexes = files.flatMap((file) => {
    const { title, pdfUrl, format } = file;
    if (perComplex && candidates.indexOf(file) > 0) return [{ title: noticeName(title), pdfUrl }];
    if (corrected.length === 1 && originals.includes(file))
      return [{ title: '정정 전 공식 공고문', pdfUrl }];
    if (
      candidates.includes(file) ||
      (!/별첨|붙임|서식|양식/u.test(title) && !housingList.test(title))
    )
      return [];
    return [{ title, pdfUrl, ...(format === 'xlsx' && { format }) }];
  });
  return {
    pdfUrl: candidates.length === 1 || perComplex ? candidates[0].pdfUrl : null,
    ...(!main.length &&
      rawFiles.some(({ title }) => isHwpNotice(title)) && {
        hwpOnly: true,
        hwpFiles: hwpNotices(rawFiles, page.href),
      }),
    ...(provider === 'gh' && candidates.length === 2 && candidates[0].title === candidates[1].title
      ? { equivalentPdfUrls: candidates.map(({ pdfUrl }) => pdfUrl).sort() }
      : {}),
    annexes,
    ...(corrected.length
      ? {
          revisionLabel: corrected
            .map(({ title }) => title.normalize('NFKC'))
            .sort()
            .join('|'),
          missingOriginal: originals.length === 0 && !perComplex,
        }
      : {}),
  };
}
