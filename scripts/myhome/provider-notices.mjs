import { load } from 'cheerio';

import { documentProvider } from './provider-documents.mjs';
import { noticeListRequest } from './relay.mjs';

const SH_BOARD = 'https://housing.seoul.go.kr/site/main/sh/';
const SH_HOMEPAGE = 'https://www.i-sh.co.kr/app/lay2/program/S48T1581C563/www/brd/m_247/list.do';
const SH_DETAIL = 'https://www.i-sh.co.kr/main/lay2/program/S1T294C295/www/brd/m_241/view.do';
// 포털이 늦게 싣거나 빠뜨린 공고만 보완하므로 접수 중일 만한 기간만 읽는다.
const SH_HOMEPAGE_DAYS = 60;
const GH_BOARD = 'https://www.gh.or.kr/gh/announcement-of-salerental001.do';
const GH_APPLY = 'https://apply.gh.or.kr/sb/sr/';
const LH_DETAIL = 'https://apply.lh.or.kr/lhapply/apply/wt/wrtanc/selectWrtancInfo.do';
const LH_API = 'https://apis.data.go.kr/B552555/lhLeaseNoticeInfo1/lhLeaseNoticeInfo1';
const SOCO_BOARD = 'https://soco.seoul.go.kr/youth/bbs/BMSR00015/view.do';
const SOCO_LIST = 'https://soco.seoul.go.kr/youth/pgm/home/yohome/bbsListJson.json';
// 게시판의 자치구 코드(gubunCd)는 01부터 이 순서다.
const SEOUL_DISTRICTS =
  '강남구 강동구 강북구 강서구 관악구 광진구 구로구 금천구 노원구 도봉구 동대문구 동작구 마포구 서대문구 서초구 성동구 성북구 송파구 양천구 영등포구 용산구 은평구 종로구 중구 중랑구'.split(
    ' ',
  );
const HEADERS = { 'user-agent': 'Mozilla/5.0', accept: 'text/html,application/xhtml+xml' };

const clean = (value) =>
  String(value ?? '')
    .replace(/\s+/g, ' ')
    .trim();

function date(value) {
  const match = clean(value).match(/^(\d{2}|\d{4})[.\-\s]?(\d{1,2})[.\-\s]?(\d{1,2})\.?$/);
  if (!match) return null;
  const year = match[1].length === 2 ? '20' + match[1] : match[1];
  const iso = [year, match[2].padStart(2, '0'), match[3].padStart(2, '0')].join('-');
  const parsed = new Date(iso + 'T00:00:00Z');
  return Number.isFinite(+parsed) && parsed.toISOString().startsWith(iso) ? iso : null;
}

function housingRecruitment(title) {
  return (
    /(?:입주자|입주대상자|예비입주자|입주\s*대상|잔여세대|입주\s*모집|모집\s*공고|전세임대)/.test(
      title,
    ) &&
    !/(?:당첨자|대상자\s*발표|입주자\s*발표|당첨\s*발표|경쟁률|결과\s*발표|접수\s*(?:결과|마감)|(?:모집|접수)\s*일정\s*(?:연기|변경)\s*안내|서류\s*제출|계약\s*안내|민영주택|입점|입찰|어린이집|주택\s*매입\s*(?:공고|모집))/.test(
      title,
    )
  );
}

async function fetchPage(url, headers, options) {
  try {
    return await fetch(url, { ...options, headers, signal: AbortSignal.timeout(15000) });
  } catch {
    throw new Error('공식 출처 요청 실패');
  }
}

async function readHtml(url) {
  const response = await fetchPage(url, HEADERS);
  if (!response.ok) throw new Error(`공식 게시판 HTTP ${response.status}`);
  return response.text();
}

function agencyNotice(officialSource, id, fields) {
  return {
    slug: `${officialSource}-${id}`,
    officialSource,
    startsOn: null,
    endsOn: null,
    noticeStatus: '',
    ...fields,
  };
}

function shRegions(title) {
  const district = title.match(/(?:^|[\s[(])([가-힣]{1,6}구)(?=[\s),])/u)?.[1];
  return [district ? `서울특별시 ${district}` : '서울특별시'];
}

export function parseShBoard(html, kind) {
  const $ = load(html);
  const dates = [];
  const notices = [];
  const rows = $('table').filter((_, table) => $(table).find('th').text().includes('공고게시일'));
  // A dated row identifies the expected table even if its column headings are shortened.
  const table = rows.length ? rows : $('table').filter((_, node) => $(node).find('td.td4').length);
  if (!table.length) throw new Error('SH 공고 목록을 찾을 수 없습니다.');
  table.find('tbody tr').each((_, row) => {
    const cells = $(row).children('td');
    const title = clean(cells.eq(2).text());
    const announceDate = date(cells.eq(3).text());
    if (!announceDate) return;
    dates.push(announceDate);
    const link = cells.last().find('a').attr('href');
    if (!link || !housingRecruitment(title)) return;
    const url = new URL(link, 'https://www.i-sh.co.kr');
    const id = url.searchParams.get('seq');
    if (url.hostname !== 'www.i-sh.co.kr' || !/^\d+$/.test(id ?? '')) return;
    url.protocol = 'https:';
    notices.push(
      agencyNotice('sh', id, {
        kind,
        title,
        supplier: 'SH',
        supplyType: clean(cells.eq(1).text()),
        noticeStatus: kind === '임대' ? clean(cells.eq(5).text()) : '',
        regions: shRegions(title),
        announceDate,
        officialUrl: url.href,
      }),
    );
  });
  return {
    notices,
    dates,
    next: $('div.paging a')
      .map((_, link) => $(link).attr('href'))
      .get(),
  };
}

/** 홈페이지 목록에는 공급유형 칸이 없어 제목에서 읽는다. */
function shType(title) {
  if (/미리내집/.test(title) && !/일반주택형/.test(title)) return '장기전세주택';
  return (
    title.match(
      /(?:장기전세주택|매입임대주택|장기안심주택|희망하우징|행복주택|청년안심주택|전세임대|영구임대주택|국민임대주택|재개발임대주택|두레주택|사회주택|도시형생활주택|수요자맞춤형)/,
    )?.[0] ?? ''
  );
}

/** SH 홈페이지의 공고 및 공지. 포털과 같은 글 번호(seq)를 쓴다. */
export function parseShHomepage(html, kind) {
  const $ = load(html);
  const dates = [];
  const notices = [];
  $('table a[onclick*="getDetailView"]').each((_, node) => {
    const link = $(node);
    const id = link.attr('onclick').match(/getDetailView\('(\d+)'\)/)?.[1];
    const announceDate = link
      .closest('tr')
      .children('td')
      .toArray()
      .map((cell) => clean($(cell).text()))
      // 1751 같은 글 번호도 date()로는 날짜가 되므로 형식을 먼저 본다.
      .find((text) => /^\d{4}-\d{2}-\d{2}$/.test(text));
    if (!id || !announceDate) return;
    dates.push(announceDate);
    link.find('.icoNew').remove();
    const title = clean(link.text());
    // 이 게시판에는 직원·봉사자 모집과 재계약 심사 안내도 올라온다.
    if (!housingRecruitment(title) || /희망돌보미|채용|재계약|심사\s*결과/.test(title)) return;
    notices.push(
      agencyNotice('sh', id, {
        kind,
        title,
        supplier: 'SH',
        supplyType: kind === '분양' ? '주택분양' : shType(title),
        regions: shRegions(title),
        announceDate,
        officialUrl: `${SH_DETAIL}?seq=${id}`,
      }),
    );
  });
  if (!dates.length) throw new Error('SH 홈페이지 공고 목록을 찾을 수 없습니다.');
  return { notices, dates };
}

function ghType(title) {
  return (
    title.match(
      /(?:행복주택|국민임대|영구임대|통합공공임대|공공임대|매입임대|전세임대|장기전세|공공분양|지분적립형)/,
    )?.[0] ?? ''
  );
}

export function parseGhBoard(html) {
  const $ = load(html);
  const dates = [];
  const notices = [];
  const table = $('table.board-list-table');
  if (!table.length) throw new Error('GH 공고 목록을 찾을 수 없습니다.');
  table.find('tbody tr').each((_, row) => {
    const cells = $(row).children('td');
    if (clean(cells.eq(1).text()) !== '주택') return;
    const link = cells.eq(2).find('a[href*="mode=view"]').first();
    const title = clean(link.text());
    const announceDate = date(cells.eq(4).text());
    if (!announceDate) return;
    dates.push(announceDate);
    const supplyType = ghType(title);
    if (!supplyType || !housingRecruitment(title)) return;
    const id = new URL(link.attr('href'), GH_BOARD).searchParams.get('articleNo');
    if (!/^\d+$/.test(id ?? '')) return;
    const params = new URLSearchParams({ mode: 'view', articleNo: id, srCategoryId: '12' });
    notices.push(
      agencyNotice('gh', id, {
        kind: /공공분양|지분적립형/.test(title) ? '분양' : '임대',
        title,
        supplier: 'GH',
        supplyType,
        regions: ['경기도'],
        announceDate,
        officialUrl: `${GH_BOARD}?${params}`,
      }),
    );
  });
  return {
    notices,
    dates,
    next: $('ul.pagination a')
      .map((_, link) => $(link).attr('href'))
      .get(),
  };
}

async function readBoard(initialUrl, parse, pageParameter, step, from) {
  const notices = [];
  let url = new URL(initialUrl);
  let index = Number(url.searchParams.get(pageParameter));
  for (let page = 1; page <= 40; page++) {
    const result = parse(await readHtml(url));
    notices.push(...result.notices.filter(({ announceDate }) => announceDate >= from));
    index += step;
    const next = result.next.find(
      (link) => Number(new URL(link, url).searchParams.get(pageParameter) ?? -1) === index,
    );
    if (!next || (result.dates.length && result.dates.every((value) => value < from)))
      return notices;
    const nextUrl = new URL(next, url);
    if (nextUrl.origin !== url.origin || nextUrl.pathname !== url.pathname) {
      throw new Error('공고 목록의 다음 페이지 주소가 변경됐습니다.');
    }
    url = nextUrl;
  }
  throw new Error('공고 목록 페이지 한도 초과');
}

async function readShHomepage(category, kind, from) {
  const notices = [];
  for (let page = 1; page <= 40; page++) {
    const url = new URL(SH_HOMEPAGE);
    url.search = new URLSearchParams({ multi_itm_seq: category, page: String(page) });
    const result = parseShHomepage(await readHtml(url), kind);
    notices.push(...result.notices.filter(({ announceDate }) => announceDate >= from));
    if (result.dates.every((value) => value < from)) return notices;
  }
  throw new Error('SH 홈페이지 공고 목록 페이지 한도 초과');
}

async function fetchShHomepage(from) {
  const recent = new Date(Date.now() - SH_HOMEPAGE_DAYS * 86400000).toISOString().slice(0, 10);
  const start = recent > from ? recent : from;
  const listings = await Promise.all([
    readShHomepage('2', '임대', start),
    readShHomepage('1', '분양', start),
  ]);
  return listings.flat();
}

/** 포털은 SH 공고를 늦게 싣거나 빠뜨려 홈페이지 목록으로 보완한다. 같은 공고는 상태가 있는 포털 것을 쓴다. */
export async function fetchShNotices(from) {
  const [portal, homepage] = await Promise.allSettled([fetchShPortal(from), fetchShHomepage(from)]);
  if (portal.status === 'rejected' && homepage.status === 'rejected') throw portal.reason;
  if (portal.status === 'rejected') console.warn(`SH 포털 조회 실패: ${portal.reason.message}`);
  if (homepage.status === 'rejected')
    console.warn(`SH 홈페이지 조회 실패: ${homepage.reason.message}`);
  const notices = new Map();
  for (const notice of [...(homepage.value ?? []), ...(portal.value ?? [])])
    notices.set(notice.slug, notice);
  return [...notices.values()];
}

async function fetchShPortal(from) {
  const rent = `${SH_BOARD}publicLease/list?cp=1`;
  const sale = `${SH_BOARD}publicSale/list?cp=1`;
  const listings = await Promise.all([
    readBoard(rent, (html) => parseShBoard(html, '임대'), 'cp', 1, from),
    readBoard(sale, (html) => parseShBoard(html, '분양'), 'cp', 1, from),
  ]);
  return listings.flat();
}

export async function fetchGhNotices(from) {
  const url = `${GH_BOARD}?mode=list&srCategoryId=12&articleLimit=10&article.offset=0`;
  const [notices, applicationLists] = await Promise.all([
    readBoard(url, parseGhBoard, 'article.offset', 10, from),
    Promise.allSettled(['sr7150', 'sr7155'].map((section) => readGhApplicationList(section, from))),
  ]);
  const applications = applicationLists.flatMap((result) => {
    if (result.status === 'fulfilled') return result.value;
    console.warn(`GH 청약센터 일정 보완 실패: ${result.reason.message}`);
    return [];
  });
  const pairs = (same) => (notice, entry) =>
    same(entry.title, notice.title) &&
    Math.abs(Date.parse(entry.announceDate) - Date.parse(notice.announceDate)) <= 86400000;
  const samePost = pairs(sameGhTitle);
  const similarPost = pairs((first, second) =>
    sameGhTitle(looseGhTitle(first), looseGhTitle(second)),
  );
  // 제목이 같은 짝이 없는 글끼리만 표기 차이를 넘어 잇는다.
  const unpaired = applications.filter(
    (entry) => !notices.some((notice) => samePost(notice, entry)),
  );
  const matched = new Set();
  const combined = notices.map((notice) => {
    const exact = applications.filter((entry) => samePost(notice, entry));
    const matches = exact.length ? exact : unpaired.filter((entry) => similarPost(notice, entry));
    if (matches.length !== 1) return notice;
    const { slug, officialUrl, endsOn, noticeStatus, regions } = matches[0];
    matched.add(slug);
    return { ...notice, detailUrl: officialUrl, endsOn, noticeStatus, regions };
  });
  return [...combined, ...applications.filter(({ slug }) => !matched.has(slug))];
}

const ghTitle = (title) =>
  title
    .replace(/\(\s*\d+\s*개\s*지구\s*\)/g, '')
    .replace(/[\s·ㆍ.,()]/g, '')
    .replace(/공고문$/, '공고');

/** GH는 같은 모집을 게시판에만 연도와 '입주자 및'을 붙여 올리기도 한다. */
const looseGhTitle = (title) =>
  title.replace(/^\s*['‘’]?(?:20)?\d{2}년\s*/u, '').replace(/입주자\s*및\s*(?=예비\s*입주자)/u, '');

function sameGhTitle(first, second) {
  const a = ghTitle(first);
  const b = ghTitle(second);
  return (
    a === b ||
    a.replace(/\d+단지(?=국민임대주택)/, '') === b ||
    b.replace(/\d+단지(?=국민임대주택)/, '') === a
  );
}

function readGhApplicationList(section, from) {
  const base = new URL(`${section}/`, GH_APPLY);
  const listUrl = new URL('selectPbancRentHouseList.do?pageIndex=1', base);
  return readBoard(listUrl, (html) => parseGhApplicationList(html, base), 'pageIndex', 1, from);
}

function parseGhApplicationList(html, base) {
  const $ = load(html);
  const dates = [];
  const rows = $('a[data-pbancno][data-pbanckndcd]');
  if (!rows.length) throw new Error('GH 청약센터 공고 목록을 찾을 수 없습니다.');
  const notices = rows.toArray().flatMap((node) => {
    const link = $(node);
    const id = link.attr('data-pbancno');
    const group = link.attr('data-pbanckndcd');
    if (!/^\d+$/.test(id ?? '') || !/^\d+$/.test(group ?? '')) return [];
    const cells = link.closest('tr').children('td');
    const city = clean(cells.eq(3).text());
    const title = clean(link.text());
    const announceDate = date(cells.eq(5).text());
    if (!announceDate) return [];
    dates.push(announceDate);
    if (!housingRecruitment(title)) return [];
    const detailUrl = new URL('selectPbancDetailView.do', base);
    detailUrl.search = new URLSearchParams({ pbancKndCd: group, pbancNo: id, previewYn: 'N' });
    return [
      agencyNotice('gh', id, {
        slug: `gh-apply-${group}-${id}`,
        kind: '임대',
        supplier: 'GH',
        supplyType: clean(cells.eq(1).text()),
        title,
        announceDate,
        endsOn: date(cells.eq(6).text()),
        noticeStatus: clean(cells.eq(7).text()),
        regions: [city && city !== '경기도' && city !== '-' ? `경기도 ${city}` : '경기도'],
        officialUrl: detailUrl.href,
      }),
    ];
  });
  const next = $('#paging a[data-page]')
    .map((_, link) => `?pageIndex=${$(link).attr('data-page')}`)
    .get();
  return { notices, dates, next };
}

export function readApplicationPeriod(text, announcement) {
  const match = clean(text).match(
    /(?<!서류\s?)(?<!서류\s?제출\s?)(?:접수|신청)\s*기간\s*[:：]?\s*(?:(20\d{2})[.\-/년\s]+)?(\d{1,2})[.\-/월\s]+(\d{1,2})[.일\s]*(?:\([가-힣]+\))?\s*(?:\d{1,2}:\d{2}\s*)?[~∼～-]\s*(?:(20\d{2})[.\-/년\s]+)?(\d{1,2})[.\-/월\s]+(\d{1,2})/,
  );
  if (!match || !announcement) return {};
  const [, explicitStartYear, startMonth, startDay, explicitEndYear, endMonth, endDay] = match;
  const startYear = explicitStartYear ?? announcement.slice(0, 4);
  const endYear =
    explicitEndYear ?? String(Number(startYear) + Number(+startMonth === 12 && +endMonth === 1));
  const startsOn = date(`${startYear}-${startMonth}-${startDay}`);
  const endsOn = date(`${endYear}-${endMonth}-${endDay}`);
  return startsOn && endsOn && startsOn <= endsOn ? { startsOn, endsOn } : {};
}

export async function enrichBoardNotice(notice) {
  const $ = load(await readHtml(notice.detailUrl ?? notice.officialUrl));
  const paragraphs = $(
    'td.cont p, td.cont li, td.cont tr, .board-view-content p, .board-view-content li, .bul_list li',
  ).toArray();
  for (const paragraph of paragraphs) {
    const period = readApplicationPeriod($(paragraph).text(), notice.announceDate);
    if (period.startsOn) return { ...notice, ...period };
  }
  return notice;
}

export function readLhApplicationStart(html, announcement) {
  const $ = load(html);
  const period = readApplicationPeriod(`접수기간 ${$('#sta_acpDt').text()}`, announcement);
  if (period.startsOn) return period.startsOn;
  return date(html.match(/\bvar\s+sbscAcpStDt\s*=\s*['"]([^'"]+)['"]/)?.[1]);
}

function lhNotice(row) {
  const id = String(row.PAN_ID ?? '');
  const code = String(row.AIS_TP_CD ?? '');
  const type = String(row.UPP_AIS_TP_CD ?? '');
  const supplierCode = String(row.CCR_CNNT_SYS_DS_CD ?? '');
  const supplyType = clean(row.AIS_TP_CD_NM);
  if (code === '40' || /어린이집/.test(supplyType)) return null;
  if (!/^\d+$/.test(id) || !/^\d+$/.test(code) || !/^\d+$/.test(supplierCode) || !row.PAN_NM) {
    throw new Error('LH API 공고 식별 정보가 누락됐습니다.');
  }
  const sale = type === '05' || type === '54' || (type === '39' && code === '39');
  const url = new URL(LH_DETAIL);
  url.search = new URLSearchParams({
    panId: id,
    ccrCnntSysDsCd: supplierCode,
    uppAisTpCd: type,
    aisTpCd: code,
    mi: sale ? '1027' : '1026',
  });
  const region = clean(row.CNP_CD_NM);
  return agencyNotice('lh', id, {
    kind: sale ? '분양' : '임대',
    title: clean(row.PAN_NM),
    supplier: 'LH',
    supplyType,
    noticeStatus: clean(row.PAN_SS),
    regions: region ? [region] : [],
    announceDate: date(row.PAN_DT) ?? date(row.PAN_NT_ST_DT),
    endsOn: date(row.CLSG_DT),
    officialUrl: url.href,
  });
}

export async function fetchLhNotices(key, from, to) {
  const size = 100;
  const groups = await Promise.all(
    ['05', '06', '13', '39', '54'].map(async (type) => {
      const notices = [];
      for (let page = 1; page <= 40; page++) {
        const url = new URL(LH_API);
        url.search = new URLSearchParams({
          PG_SZ: String(size),
          PAGE: String(page),
          UPP_AIS_TP_CD: type,
          PAN_ST_DT: from.replaceAll('-', ''),
          PAN_ED_DT: to.replaceAll('-', ''),
        });
        const request = noticeListRequest(url, key);
        const response = await fetchPage(request.url, request.headers);
        if (!response.ok) throw new Error(`LH API HTTP ${response.status}`);
        const body = await response.json();
        const result = Array.isArray(body) && body.find((entry) => entry?.resHeader);
        if (result?.resHeader?.[0]?.SS_CODE !== 'Y' || !Array.isArray(result.dsList)) {
          throw new Error('LH API 응답 형식 또는 인증 오류');
        }
        const rows = result.dsList;
        const count = rows.length ? Number(rows[0].ALL_CNT) : 0;
        if ((page > 1 && !rows.length) || !Number.isInteger(count) || count < rows.length) {
          throw new Error('LH API 페이지 응답 오류');
        }
        notices.push(...rows.map(lhNotice).filter(Boolean));
        if (page * size >= count) return notices;
      }
      throw new Error('LH API 페이지 한도 초과');
    }),
  );
  return [...new Map(groups.flat().map((notice) => [notice.slug, notice])).values()];
}

/** 본문의 "청약신청" 줄. 하루만 받으면 끝 날짜 없이 시각만 적혀 있다. */
function readSocoPeriod(text) {
  const match = text.match(
    /청약\s*(?:신청|접수일?)\s*[:：]\s*[‘’'`]?(\d{4}|\d{2})\s*\.\s*(\d{1,2})\s*\.\s*(\d{1,2})(?:[^~]{0,20}~\s*(?:[‘’'`]?(\d{4}|\d{2})\s*\.\s*)?(\d{1,2})\s*\.\s*(\d{1,2}))?/u,
  );
  if (!match) return undefined;
  const [, year, month, day, endYear, endMonth, endDay] = match;
  const startsOn = date(`${year}.${month}.${day}`);
  if (!startsOn) return undefined;
  if (!endMonth) return { startsOn, endsOn: startsOn };
  const startYear = Number(startsOn.slice(0, 4));
  const endsOn = date(
    `${endYear ?? startYear + Number(Number(endMonth) < Number(month))}.${endMonth}.${endDay}`,
  );
  return endsOn && startsOn <= endsOn ? { startsOn, endsOn } : undefined;
}

export function parseSocoBoard(body) {
  const rows = body?.resultList;
  const pages = body?.pagingInfo?.totPage;
  if (!Array.isArray(rows) || !rows.length || !Number.isInteger(pages))
    throw new Error('청년안심주택 공고 목록을 찾을 수 없습니다.');
  const dates = rows.map((row) => date(row.optn1)).filter(Boolean);
  if (!dates.length) throw new Error('청년안심주택 공고일을 읽을 수 없습니다.');
  const notices = rows.flatMap((row) => {
    const id = String(row.boardId ?? '');
    const title = clean(row.nttSj);
    const announceDate = date(row.optn1);
    if (!/^\d+$/.test(id) || !announceDate || row.delAt === 'Y' || !housingRecruitment(title))
      return [];
    const text = clean(load(row.content ?? '').text());
    const isPublic = String(row.optn2) === '1';
    const district =
      SEOUL_DISTRICTS[Number(row.gubunCd) - 1] ??
      text.match(/주택\s*위치\s*[:：]\s*서울(?:특별시|시)?\s*([가-힣]{1,4}구)(?![가-힣])/u)?.[1];
    // 마감일을 못 읽으면 접수 시작일로 둔다. 비워 두면 정리 순서가 맨 뒤로 밀려 접수가 끝난다.
    const opening = date(row.optn4);
    const period = readSocoPeriod(text) ?? { startsOn: opening, endsOn: opening };
    return [
      agencyNotice('soco', id, {
        kind: '임대',
        title,
        supplier: isPublic ? 'SH' : clean(row.optn3) || '민간임대사업자',
        supplyType: isPublic ? '청년안심주택(공공임대)' : '청년안심주택(민간임대)',
        regions: [district ? `서울특별시 ${district}` : '서울특별시'],
        announceDate,
        ...period,
        officialUrl: `${SOCO_BOARD}?boardId=${id}&menuNo=400008`,
      }),
    ];
  });
  return { notices, dates, pages };
}

/** 청년안심주택 누리집의 모집공고 게시판. 화면이 쓰는 JSON 목록을 읽는다. */
export async function fetchSocoNotices(from) {
  const notices = new Map();
  for (let page = 1; page <= 80; page++) {
    const response = await fetchPage(
      SOCO_LIST,
      { 'user-agent': HEADERS['user-agent'], accept: 'application/json' },
      {
        method: 'POST',
        body: new URLSearchParams({ bbsId: 'BMSR00015', pageIndex: String(page) }),
      },
    );
    if (!response.ok) throw new Error(`청년안심주택 게시판 HTTP ${response.status}`);
    const result = parseSocoBoard(await response.json());
    for (const notice of result.notices)
      if (notice.announceDate >= from) notices.set(notice.slug, notice);
    if (page >= result.pages || result.dates.every((value) => value < from))
      return [...notices.values()];
  }
  throw new Error('청년안심주택 공고 목록 페이지 한도 초과');
}

function identity(value) {
  if (!value) return null;
  const url = new URL(value);
  if (url.hostname === 'apply.lh.or.kr') {
    const id =
      url.searchParams.get('panId') ??
      url.searchParams.get('gv_param')?.match(/\bPAN_ID:(\d+)/i)?.[1];
    return id ? `lh-${id}` : null;
  }
  if (url.hostname === 'www.i-sh.co.kr' || url.hostname === 'i-sh.co.kr') {
    const id = url.searchParams.get('seq');
    return id ? `sh-${id}` : null;
  }
  if (url.hostname === 'www.gh.or.kr' || url.hostname === 'gh.or.kr') {
    const id = url.searchParams.get('articleNo');
    return id ? `gh-${id}` : null;
  }
  if (url.hostname === 'apply.gh.or.kr') {
    const id = url.searchParams.get('pbancNo');
    const group = url.searchParams.get('pbancKndCd');
    return id && group ? `gh-apply-${group}-${id}` : null;
  }
  if (url.hostname === 'soco.seoul.go.kr') {
    const id = url.searchParams.get('boardId');
    return id ? `soco-${id}` : null;
  }
  return null;
}

/** SH가 청년안심주택 누리집과 SH 게시판에 함께 올리는 공공임대의 회차. 제목 나머지는 서로 다르다. */
const youthRound = ({ title }) =>
  title
    .match(/(\d{4})년\s*(\d+)차\s*청년안심주택/u)
    ?.slice(1)
    .join('-');

const noticeIds = (notice) =>
  [identity(notice?.officialUrl), identity(notice?.detailUrl)].filter(Boolean);

function recruitmentTitle(notice) {
  return clean(notice.title)
    .normalize('NFKC')
    .replace(/^(?:\[(?:정정|수정|취소)\s*(?:공고)?\]\s*)+/u, '')
    .replace(/[^\p{L}\p{N}]/gu, '');
}

export function sameRecruitment(first, second) {
  return first.kind === second.kind && recruitmentTitle(first) === recruitmentTitle(second);
}

/** 마이홈 포털의 공고 화면 주소. 청약홈에서 가져온 공고는 마이홈에 없다. */
export function portalReference(notice) {
  if (notice.officialSource === 'applyhome') return undefined;
  const [slug] = [notice.slug, ...(notice.aliases ?? []).map((alias) => alias.slug)].filter(
    (value) => /^(rent|sale)-\d+$/u.test(value),
  );
  if (!slug) return undefined;
  const [kind, id] = slug.split('-');
  const page = kind === 'rent' ? 'selectRsdtRcritNtcDetailView' : 'selectLttotHouseDetailView';
  return `https://www.myhome.go.kr/hws/portal/sch/${page}.do?pblancId=${id}`;
}

/**
 * 마이홈에 정정공고가 따로 올라온 원공고. 기관·공고일·제목이 같은 공고가 하나일 때만 찾는다.
 * LH처럼 기관 화면을 직접 읽는 공고는 정정본을 거기서 찾으므로 뺀다.
 */
function separateCorrections(notices) {
  const isCorrection = ({ title }) => /^\s*\[정정\s*(?:공고)?\]/u.test(title);
  const listed = notices.filter(
    ({ officialSource, officialUrl, duplicateOf, pdfStatus }) =>
      !officialSource &&
      !documentProvider(officialUrl) &&
      !duplicateOf &&
      pdfStatus !== 'cancelled',
  );
  const pairs = new Map();
  for (const correction of listed.filter(isCorrection)) {
    const same = listed.filter(
      (notice) =>
        notice !== correction &&
        notice.supplier === correction.supplier &&
        notice.announceDate === correction.announceDate &&
        sameRecruitment(notice, correction),
    );
    if (same.length === 1 && !isCorrection(same[0])) pairs.set(correction.slug, same[0]);
  }
  return pairs;
}

/**
 * SH가 내리고 같은 날 같은 제목으로 다시 올린 공고. 내린 글이 이번 목록에 없을 때만 새 글로 잇는다.
 * SH 조회가 실패하면 둘 다 목록에 없으므로 이전에 이은 결과를 유지한다.
 */
function shReposts(notices, touched) {
  const listed = notices.filter(({ officialSource }) => officialSource === 'sh');
  const pairs = new Map();
  for (const notice of listed) {
    if (touched.has(notice.slug) || !notice.announceDate) continue;
    const repost = listed.find(
      (other) =>
        other !== notice &&
        (touched.has(other.slug) || notice.duplicateOf === other.slug) &&
        other.announceDate === notice.announceDate &&
        sameRecruitment(notice, other),
    );
    if (repost) pairs.set(notice.slug, repost);
  }
  return pairs;
}

export function mergeNotices(previous, myhome, official) {
  const catalog = new Map(previous.map((notice) => [notice.slug, notice]));
  const identities = new Map();
  const aliasOwners = new Map();
  const index = (notice) => {
    for (const id of noticeIds(notice)) {
      if (!identities.has(id)) identities.set(id, new Set());
      identities.get(id).add(notice.slug);
    }
    for (const alias of notice.aliases ?? []) aliasOwners.set(alias.slug, notice.slug);
  };
  for (const notice of previous) index(notice);
  const matches = (notice) =>
    [...new Set(noticeIds(notice).flatMap((id) => [...(identities.get(id) ?? [])]))].map((slug) =>
      catalog.get(slug),
    );
  const touched = new Set();
  for (const item of [...myhome, ...official]) {
    const id = identity(item.officialUrl);
    const related = matches(item);
    const sameScope = related.filter((notice) => sameRecruitment(item, notice));
    const existingOfficial = (
      sameScope.length ? sameScope : related.length === 1 ? related : []
    ).find(({ officialSource }) => officialSource);
    const equivalent = item.officialSource
      ? (existingOfficial ??
        sameScope.find(({ slug }) => touched.has(slug)) ??
        sameScope[0] ??
        (related.length === 1 ? related[0] : undefined))
      : existingOfficial && sameRecruitment(item, existingOfficial)
        ? existingOfficial
        : undefined;
    const alias = catalog.get(aliasOwners.get(item.slug));
    const aliasOwner =
      alias && (id ? noticeIds(alias).includes(id) : sameRecruitment(alias, item))
        ? alias
        : undefined;
    const slug = catalog.has(item.slug)
      ? item.slug
      : (aliasOwner?.slug ?? equivalent?.slug ?? item.slug);
    const old = catalog.get(slug);
    const oldId = identity(old?.officialUrl);
    const sameIdentity = !id || id === oldId || id === identity(old?.detailUrl);
    const source = !item.officialSource && old?.officialSource && sameIdentity ? old : item;
    const other = source === item ? old : item;
    const base = {
      ...item,
      slug,
      officialSource: source.officialSource,
      title: source.title,
      supplier: source.supplier,
      kind: source.kind,
      supplyType: source.supplyType || other?.supplyType || '',
      noticeStatus: source.noticeStatus || other?.noticeStatus || '',
      announceDate: source.announceDate ?? other?.announceDate ?? null,
      startsOn: source.startsOn ?? other?.startsOn ?? null,
      endsOn: source.endsOn ?? other?.endsOn ?? null,
      regions:
        other?.regions?.some((region) => region.includes(' ')) &&
        !source.regions?.some((region) => region.includes(' '))
          ? other.regions
          : source.regions?.length
            ? source.regions
            : (other?.regions ?? []),
      officialUrl: source.officialUrl ?? other?.officialUrl ?? null,
      detailUrl: source.detailUrl ?? (sameIdentity ? other?.detailUrl : undefined),
    };
    if (base.startsOn && base.endsOn && base.startsOn > base.endsOn) base.startsOn = null;
    const sameUrl = old?.officialUrl === base.officialUrl || (id && oldId === id);
    const changedCorrection =
      /정정|취소/.test(base.title + base.noticeStatus) &&
      (old?.title !== base.title || old?.noticeStatus !== base.noticeStatus);
    const sameVersion = sameUrl && !changedCorrection;
    const aliases = new Map((old?.aliases ?? []).map((alias) => [alias.slug, alias]));
    if (item.slug !== slug)
      aliases.set(item.slug, { slug: item.slug, officialUrl: item.officialUrl ?? null });
    const pdfStatus = /(?:^\s*\[취소\]|취소\s*공고|공고\s*취소)/u.test(
      base.title + base.noticeStatus,
    )
      ? 'cancelled'
      : documentProvider(base.officialUrl)
        ? 'pending'
        : 'manual';
    const previousStatus = sameVersion ? old?.pdfStatus : undefined;
    catalog.set(slug, {
      ...(sameVersion ? old : {}),
      ...base,
      ...(aliases.size && { aliases: [...aliases.values()] }),
      ...(old?.recruitmentId && { recruitmentId: old.recruitmentId }),
      ...(changedCorrection
        ? { documentRevision: JSON.stringify([base.officialUrl, base.title, base.noticeStatus]) }
        : old?.documentRevision && { documentRevision: old.documentRevision }),
      pdfStatus:
        pdfStatus === 'cancelled' || previousStatus === 'manual'
          ? pdfStatus
          : (previousStatus ?? pdfStatus),
    });
    for (const previousId of noticeIds(old)) identities.get(previousId)?.delete(slug);
    index(base);
    touched.add(slug);
  }
  const reposts = shReposts([...catalog.values()], touched);
  const shRounds = new Map(
    [...catalog.values()]
      .filter(
        (notice) =>
          notice.officialSource === 'sh' && !reposts.has(notice.slug) && youthRound(notice),
      )
      .map((notice) => [youthRound(notice), notice]),
  );
  const merged = [...catalog.values()].map((notice) => {
    const primary =
      reposts.get(notice.slug) ??
      (notice.officialSource === 'soco'
        ? notice.supplier === 'SH' && shRounds.get(youthRound(notice))
        : !notice.officialSource &&
          matches(notice).find((other) => other.officialSource && sameRecruitment(notice, other)));
    if (primary) return { ...notice, duplicateOf: primary.slug };
    return notice.duplicateOf || notice.correctedNoticeUrl
      ? { ...notice, duplicateOf: undefined, correctedNoticeUrl: undefined }
      : notice;
  });
  for (const [slug, original] of separateCorrections(merged)) {
    original.duplicateOf = slug;
    merged.find((notice) => notice.slug === slug).correctedNoticeUrl = portalReference(original);
  }
  const bySlug = new Map(merged.map((notice) => [notice.slug, notice]));
  for (const notice of merged) {
    const owner = bySlug.get(notice.duplicateOf);
    if (!owner) continue;
    const aliases = new Map((owner.aliases ?? []).map((alias) => [alias.slug, alias]));
    aliases.set(notice.slug, { slug: notice.slug, officialUrl: notice.officialUrl ?? null });
    owner.aliases = [...aliases.values()];
  }
  return { notices: merged, touched };
}
