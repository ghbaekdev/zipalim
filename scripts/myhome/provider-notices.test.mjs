import assert from 'node:assert/strict';
import test from 'node:test';

import {
  fetchGhNotices,
  fetchLhNotices,
  fetchShNotices,
  fetchSocoNotices,
  mergeNotices,
  parseGhBoard,
  parseShBoard,
  parseShHomepage,
  parseSocoBoard,
  readApplicationPeriod,
} from './provider-notices.mjs';

test('SH keeps original SH IDs and distinguishes announcement dates from result dates', () => {
  const html = `<table><thead><tr><th>공고명</th></tr></thead><tbody><tr>
    <td>1</td><td>수요자맞춤형</td><td class="txl">금천구 신혼부부 입주자 모집 공고</td>
    <td class="td4">2026-11-19</td><td>2027-01-15</td><td>모집중</td><td>공급부</td>
    <td><a href="https://www.i-sh.co.kr/main/lay2/program/S1T294C295/www/brd/m_241/view.do?seq=313225">바로가기</a></td>
    </tr></tbody></table>`;
  const [notice] = parseShBoard(html, '임대').notices;
  assert.equal(notice.slug, 'sh-313225');
  assert.equal(notice.announceDate, '2026-11-19');
  assert.equal(notice.endsOn, null);
  assert.deepEqual(notice.regions, ['서울특별시 금천구']);
  assert.deepEqual(
    readApplicationPeriod('■ 접수기간 : 2026.11.24.(화) ~ 12.07.(월) 18시까지', '2026-11-19'),
    {
      startsOn: '2026-11-24',
      endsOn: '2026-12-07',
    },
  );
  assert.deepEqual(readApplicationPeriod('신청기간: 2026.11.30. ~ 2025.12.04.', '2026-11-19'), {});
});

const shHomepageRow = (id, title, date) => `<tr><td>1751</td>
  <td class="txtL"><a href="#" onclick="javascript:getDetailView('${id}');return false;">
    <span class="icoNew">NEW</span> ${title}</a></td>
  <td>미리내집공급부</td><td class="num">${date}</td><td class="num">10</td></tr>`;
const shHomepage = (rows) =>
  `<table><tbody>${rows}</tbody></table><table><tbody><tr><td>안내</td></tr></tbody></table>`;

test('SH homepage board keeps recruitment notices with the same IDs as the portal', () => {
  const { notices, dates } = parseShHomepage(
    shHomepage(
      [
        shHomepageRow(
          315160,
          '제9차 장기전세주택2(미리내집) 입주자 모집 공고(2026. 12. 21.)',
          '2026-12-21',
        ),
        shHomepageRow(
          315111,
          '제7차 장기전세주택2(2026.4.24.공고) 예비 2차 입주대상자 발표',
          '2026-12-18',
        ),
        shHomepageRow(
          312658,
          '2027년 강남주거안심종합센터 희망돌보미(사무지원) 모집공고',
          '2026-11-02',
        ),
        shHomepageRow(
          312297,
          '장기안심주택 2027년 2월 재계약 대상자 입주자격 심사결과',
          '2026-10-30',
        ),
      ].join(''),
    ),
    '임대',
  );
  assert.deepEqual(dates, ['2026-12-21', '2026-12-18', '2026-11-02', '2026-10-30']);
  assert.equal(notices.length, 1);
  assert.equal(notices[0].slug, 'sh-315160');
  assert.equal(notices[0].title, '제9차 장기전세주택2(미리내집) 입주자 모집 공고(2026. 12. 21.)');
  assert.equal(notices[0].supplyType, '장기전세주택');
  assert.equal(notices[0].announceDate, '2026-12-21');
  assert.equal(
    notices[0].officialUrl,
    'https://www.i-sh.co.kr/main/lay2/program/S1T294C295/www/brd/m_241/view.do?seq=315160',
  );
  assert.throws(() => parseShHomepage('<table></table>', '임대'), /SH 홈페이지/);
});

function mockSh(t, { portalFails = false, homepageFails = false } = {}) {
  const portalRow = `<tr><td>1</td><td>수요자맞춤형</td><td>동작구 신혼부부 입주자 모집 공고</td>
    <td class="td4">2026-12-14</td><td>-</td><td>모집중</td><td>공급부</td>
    <td><a href="https://www.i-sh.co.kr/view.do?seq=314821">바로가기</a></td></tr>`;
  const pages = [];
  t.mock.timers.enable({ apis: ['Date'], now: new Date('2026-12-21T10:00:00Z') });
  t.mock.method(console, 'warn', () => {});
  t.mock.method(globalThis, 'fetch', async (input) => {
    const url = new URL(input);
    if (url.hostname === 'housing.seoul.go.kr') {
      if (portalFails) return new Response('', { status: 503 });
      const row = url.pathname.includes('publicLease') ? portalRow : '';
      return new Response(
        `<table><thead><tr><th>공고게시일</th></tr></thead><tbody>${row}</tbody></table>`,
      );
    }
    if (homepageFails) return new Response('', { status: 503 });
    const page = Number(url.searchParams.get('page'));
    if (url.searchParams.get('multi_itm_seq') === '1')
      return new Response(shHomepage(shHomepageRow(1, '분양주택 당첨자 발표', '2026-01-01')));
    pages.push(page);
    return new Response(
      shHomepage(
        page === 1
          ? shHomepageRow(315160, '제9차 미리내집 입주자 모집 공고', '2026-12-21') +
              shHomepageRow(314821, '동작구 신혼부부 입주자 모집 공고', '2026-12-14')
          : shHomepageRow(300000 + page, '행복주택 입주자 모집공고', '2026-08-28'),
      ),
    );
  });
  return pages;
}

test('SH adds notices the portal has not listed yet and stops at the first old page', async (t) => {
  const pages = mockSh(t);
  const notices = await fetchShNotices('2026-07-01');
  assert.deepEqual(notices.map(({ slug }) => slug).sort(), ['sh-314821', 'sh-315160']);
  const listed = notices.find(({ slug }) => slug === 'sh-314821');
  assert.equal(listed.noticeStatus, '모집중');
  assert.equal(listed.supplyType, '수요자맞춤형');
  assert.deepEqual(pages, [1, 2]);
});

test('SH continues with the other source when one fails and fails when both do', async (t) => {
  await t.test('homepage down', async (t) => {
    mockSh(t, { homepageFails: true });
    const notices = await fetchShNotices('2026-07-01');
    assert.deepEqual(
      notices.map(({ slug }) => slug),
      ['sh-314821'],
    );
  });
  await t.test('portal down', async (t) => {
    mockSh(t, { portalFails: true });
    assert.equal((await fetchShNotices('2026-07-01')).length, 2);
  });
  await t.test('both down', async (t) => {
    mockSh(t, { portalFails: true, homepageFails: true });
    await assert.rejects(fetchShNotices('2026-07-01'), /503/);
  });
});

test('GH board accepts housing offerings and ignores private sales and result notices', () => {
  const row = (id, title) =>
    `<tr><td>1</td><td>주택</td><td><a href="?mode=view&amp;articleNo=${id}">${title}</a></td><td>공급부</td><td>26.11.25</td></tr>`;
  const html = `<table class="board-list-table"><tbody>
    ${row(12345, '안양냉천 경기행복주택 입주자 모집 공고')}
    ${row(12346, '광교 A17 공공분양주택 입주자 모집공고')}
    ${row(12347, '민영주택 입주자 모집공고')}
    ${row(12348, '행복주택 입주자 모집 결과 발표')}
    </tbody></table>`;
  const { notices } = parseGhBoard(html);
  assert.deepEqual(
    notices.map(({ slug, kind }) => [slug, kind]),
    [
      ['gh-12345', '임대'],
      ['gh-12346', '분양'],
    ],
  );
});

test('GH joins the board and application center posts of one recruitment despite their titles', async (t) => {
  const joined = async (boardRows, applicationRows) => {
    const board = `<table class="board-list-table"><tbody>${boardRows
      .map(
        ([id, title, date]) =>
          `<tr><td>1</td><td>주택</td><td><a href="?mode=view&articleNo=${id}">${title}</a></td><td></td><td>${date}</td></tr>`,
      )
      .join('')}</tbody></table>`;
    const applications = `<table><tbody>${applicationRows
      .map(
        ([id, title, date]) =>
          `<tr><td>1</td><td>매입임대</td><td><a data-pbancno="${id}" data-pbanckndcd="01">${title}</a></td><td>경기도</td><td></td><td>${date}</td><td>2027.01.15</td><td>공고중</td></tr>`,
      )
      .join('')}</tbody></table>`;
    t.mock.method(globalThis, 'fetch', async (input) => {
      const { hostname, pathname } = new URL(input);
      if (hostname === 'www.gh.or.kr') return new Response(board);
      return new Response(
        pathname.includes('/sr7155/')
          ? applications
          : '<table><tr><td><a data-pbancno="1" data-pbanckndcd="01">지난 공고</a></td></tr></table>',
      );
    });
    return (await fetchGhNotices('2026-12-01')).map(({ slug, detailUrl, endsOn }) => [
      slug,
      detailUrl ? new URL(detailUrl).searchParams.get('pbancNo') : null,
      endsOn,
    ]);
  };
  const both = '신혼·신생아 매입임대주택Ⅱ(전세형) 입주자 및 예비입주자 모집공고';
  const waiting = '신혼·신생아 매입임대주택Ⅱ(전세형) 예비입주자 모집공고';

  for (const year of ['26년 ', "'26년 ", '2026년 ', ''])
    assert.deepEqual(
      await joined([[65495, year + both, '26.12.31']], [[863, waiting, '2026.12.31']]),
      [['gh-65495', '863', '2027-01-15']],
    );

  // 두 모집이 같은 날 따로 올라오면 제목이 똑같은 것끼리 잇는다
  assert.deepEqual(
    await joined(
      [
        [1, both, '26.12.31'],
        [2, waiting, '26.12.31'],
      ],
      [
        [11, both, '2026.12.31'],
        [12, waiting, '2026.12.31'],
      ],
    ),
    [
      ['gh-1', '11', '2027-01-15'],
      ['gh-2', '12', '2027-01-15'],
    ],
  );
  // 제목이 똑같은 짝이 있는 공고는 비슷한 제목의 다른 글에 붙이지 않는다
  assert.deepEqual(
    await joined(
      [
        [1, both, '26.12.31'],
        [2, waiting, '26.12.31'],
      ],
      [[12, waiting, '2026.12.31']],
    ),
    [
      ['gh-1', null, null],
      ['gh-2', '12', '2027-01-15'],
    ],
  );
  // 공고일이 다르거나 유형이 다르면 따로 둔다
  for (const row of [
    [863, waiting, '2026.12.24'],
    [863, waiting.replace('Ⅱ(전세형)', 'Ⅰ'), '2026.12.31'],
  ])
    assert.equal((await joined([[65495, both, '26.12.31']], [row])).length, 2);
});

test('LH API reads paginated envelopes and builds a canonical URL with leading zeros', async (t) => {
  let requested = 0;
  t.mock.method(globalThis, 'fetch', async (url) => {
    const params = new URL(url).searchParams;
    assert.equal(params.get('serviceKey'), 'fake-key');
    assert.equal(params.get('PAN_ST_DT'), '20261101');
    requested++;
    if (params.get('UPP_AIS_TP_CD') !== '39')
      return Response.json([{}, { resHeader: [{ SS_CODE: 'Y' }], dsList: [] }]);
    const page = Number(params.get('PAGE'));
    const size = Number(params.get('PG_SZ'));
    const rows = Array.from({ length: page === 1 ? size : 1 }, (_, index) => ({
      PAN_ID: String((page - 1) * size + index + 1).padStart(10, '0'),
      PAN_NM: '공공분양 모집',
      PAN_DT: '20261119',
      CLSG_DT: '2026.12.04',
      UPP_AIS_TP_CD: '39',
      AIS_TP_CD: '39',
      AIS_TP_CD_NM: '공공분양(신혼희망)',
      CCR_CNNT_SYS_DS_CD: '02',
      ALL_CNT: String(size + 1),
    }));
    return Response.json([{ dsSch: [] }, { resHeader: [{ SS_CODE: 'Y' }], dsList: rows }]);
  });
  const notices = await fetchLhNotices('fake-key', '2026-11-01', '2026-11-29');
  assert.equal(requested, 6);
  assert.equal(notices[0].slug, 'lh-0000000001');
  assert.equal(notices[0].kind, '분양');
  assert.match(notices[0].officialUrl, /panId=0000000001.*mi=1027/);
  assert.equal(notices[0].endsOn, '2026-12-04');
});

test('official dates override Myhome and the existing slug survives subsequent partial runs', () => {
  const officialUrl =
    'https://apply.lh.or.kr/lhapply/apply/wt/wrtanc/selectWrtancInfo.do?panId=0000061068';
  const myhome = {
    slug: 'rent-21549',
    title: '안산 영구임대',
    supplier: 'LH',
    officialUrl,
    startsOn: '2026-11-23',
    endsOn: '2026-12-02',
    regions: ['경기도 안산시'],
  };
  const lh = {
    ...myhome,
    slug: 'lh-0000061068',
    officialSource: 'lh',
    startsOn: null,
    endsOn: '2026-11-25',
    regions: ['경기도'],
  };
  const first = mergeNotices([], [myhome], [lh]);
  assert.equal(first.notices.length, 1);
  assert.equal(first.notices[0].slug, myhome.slug);
  assert.equal(first.notices[0].endsOn, lh.endsOn);
  assert.equal(first.notices[0].startsOn, myhome.startsOn);
  assert.deepEqual(first.notices[0].regions, myhome.regions);
  const second = mergeNotices(first.notices, [myhome], []);
  assert.equal(second.notices[0].endsOn, lh.endsOn);
  const third = mergeNotices([lh], [myhome], [lh]);
  assert.deepEqual(
    third.notices.map(({ slug }) => slug),
    [lh.slug],
  );
});

test('same-ID LH correction invalidates parsed PDF data', () => {
  const officialUrl = 'https://apply.lh.or.kr/view?panId=123';
  const old = {
    slug: 'rent-1',
    title: '원공고',
    officialSource: 'lh',
    officialUrl,
    noticeStatus: '공고중',
    pdfStatus: 'parsed',
    pdfHash: 'old',
  };
  const correction = {
    slug: 'lh-123',
    title: '[정정공고] 원공고',
    officialSource: 'lh',
    officialUrl,
    noticeStatus: '공고중',
  };
  const {
    notices: [notice],
  } = mergeNotices([old], [], [correction]);
  assert.equal(notice.pdfStatus, 'pending');
  assert.equal(notice.pdfHash, undefined);
});

test('an older agency listing cannot overwrite a Myhome slug that moved to another official ID', () => {
  const url = (id) => 'https://apply.lh.or.kr/view?panId=' + id;
  const previous = {
    slug: 'rent-1',
    officialUrl: url(123),
    title: '행복주택 모집',
    officialSource: 'lh',
    aliases: [{ slug: 'lh-123', officialUrl: url(123) }],
  };
  const myhome = { slug: 'rent-1', officialUrl: url(456), title: '[정정공고] 행복주택 모집' };
  const official = [
    { slug: 'lh-456', officialUrl: url(456), title: myhome.title, officialSource: 'lh' },
    { slug: 'lh-123', officialUrl: url(123), title: previous.title, officialSource: 'lh' },
  ];
  const { notices } = mergeNotices([previous], [myhome], official);
  assert.equal(notices.find(({ slug }) => slug === 'rent-1').officialUrl, url(456));
});

test('a shared LH document preserves distinct recruitment scopes and hides a matching Myhome duplicate', () => {
  const officialUrl = 'https://apply.lh.or.kr/view?panId=2015122300021044';
  const overall = {
    slug: 'rent-21564',
    kind: '임대',
    title: '영암,해남지역 국민임대주택 예비입주자 모집',
    officialUrl,
    startsOn: '2026-12-01',
    endsOn: '2026-12-02',
  };
  const complex = {
    ...overall,
    slug: 'rent-21561',
    title: '영암용앙1 국민임대주택 예비입주자 모집',
    startsOn: '2026-11-30',
    endsOn: '2026-11-30',
  };
  const archived = { ...overall, slug: 'rent-1' };
  const correction = {
    ...overall,
    slug: 'lh-2015122300021044',
    officialSource: 'lh',
    supplier: 'LH',
    title: '[정정공고] ' + overall.title,
  };
  const { notices } = mergeNotices([complex, overall, archived], [complex, overall], [correction]);
  assert.equal(notices.find((n) => n.slug === complex.slug).endsOn, '2026-11-30');
  assert.equal(notices.find((n) => n.slug === overall.slug).officialSource, 'lh');
  assert.equal(notices.find((n) => n.slug === archived.slug).duplicateOf, overall.slug);
  assert.equal(notices.filter((n) => !n.duplicateOf).length, 2);
});

test('SH and GH official entries replace matching Myhome entries in the list', () => {
  for (const [source, id, officialUrl] of [
    ['sh', '313225', 'https://www.i-sh.co.kr/view.do?seq=313225'],
    ['gh', '65394', 'https://www.gh.or.kr/gh/announcement-of-salerental001.do?articleNo=65394'],
  ]) {
    const previous = {
      slug: 'rent-1',
      title: '행복주택 모집공고',
      officialUrl,
      kind: '임대',
      pdfStatus: 'manual',
    };
    const duplicate = { ...previous, slug: 'rent-2' };
    const agency = {
      ...previous,
      slug: source + '-' + id,
      officialSource: source,
      supplier: source.toUpperCase(),
    };
    const { notices } = mergeNotices([previous, duplicate], [], [agency]);
    assert.equal(notices.filter((n) => !n.duplicateOf).length, 1);
    assert.equal(notices.find((n) => !n.duplicateOf).supplier, source.toUpperCase());
    assert.equal(notices.find((n) => !n.duplicateOf).pdfStatus, 'pending');
    assert.equal(notices.find((n) => n.slug === duplicate.slug).duplicateOf, previous.slug);
  }
});

test('keeps both incoming source IDs when a verified matching recruitment is folded into one item', () => {
  const shared = {
    title: '신혼부부 행복주택',
    kind: '임대',
    officialUrl: 'https://www.i-sh.co.kr/view?seq=741',
    regions: ['서울'],
  };
  const myhome = { ...shared, slug: 'rent-741' };
  const sh = { ...shared, slug: 'sh-741', officialSource: 'sh' };
  const first = mergeNotices([], [myhome], [sh]).notices;
  assert.equal(first.length, 1);
  assert.deepEqual(
    first[0].aliases.map(({ slug }) => slug),
    ['sh-741'],
  );
  const second = mergeNotices(first, [], [sh]).notices;
  assert.equal(second.length, 1);
  assert.equal(second[0].slug, 'rent-741');
  assert.equal(second[0].aliases[0].officialUrl, shared.officialUrl);
});

const socoRow = (fields) => ({
  boardId: 6944,
  nttSj: '[민간임대] 숭곡초교역(예정) 성북펠릭스 추가모집공고',
  optn1: '2026-12-17',
  optn2: '2',
  optn3: '꿈꾸는 이상(주)',
  optn4: '2026-12-21',
  gubunCd: '17',
  delAt: 'N',
  content:
    '<p>■청약신청 : ‘26. 12. 21. (월) 00:00 ~ 12. 22. (화) 23:00</p><p>■계약 : ‘27. 1. 5.</p>',
  ...fields,
});
const socoBody = (rows, totPage = 1) => ({ pagingInfo: { totPage }, resultList: rows });

test('youth safe housing board rows become rental notices with the period from the body', () => {
  const [notice] = parseSocoBoard(socoBody([socoRow()])).notices;
  assert.deepEqual(notice, {
    slug: 'soco-6944',
    officialSource: 'soco',
    startsOn: '2026-12-21',
    endsOn: '2026-12-22',
    noticeStatus: '',
    kind: '임대',
    title: '[민간임대] 숭곡초교역(예정) 성북펠릭스 추가모집공고',
    supplier: '꿈꾸는 이상(주)',
    supplyType: '청년안심주택(민간임대)',
    regions: ['서울특별시 성북구'],
    announceDate: '2026-12-17',
    officialUrl: 'https://soco.seoul.go.kr/youth/bbs/BMSR00015/view.do?boardId=6944&menuNo=400008',
  });
});

test('youth safe housing periods follow every wording the board uses', () => {
  const period = (content) => {
    const [{ startsOn, endsOn }] = parseSocoBoard(socoBody([socoRow({ content })])).notices;
    return [startsOn, endsOn];
  };
  assert.deepEqual(
    period('<p>■청약신청 : ‘26. 12. 21. (월) 10:00 ~ 23:00</p><p>■발표 : 12. 22.</p>'),
    ['2026-12-21', '2026-12-21'],
  );
  assert.deepEqual(period('■청약신청 : ‘26. 10. 09. (금) ~ 10.12. (월) 00:00 ~ 23:00'), [
    '2026-10-09',
    '2026-10-12',
  ]);
  assert.deepEqual(period('■청약신청 : ‘26. 10. 12. (월) ~ ‘26. 10. 14. (수) 00:00 ~ 23:00'), [
    '2026-10-12',
    '2026-10-14',
  ]);
  assert.deepEqual(period('청약 접수일 : 2026. 08. 11. (화 ) 10:00 ~ 2026. 08. 13. (목 ) 17:00'), [
    '2026-08-11',
    '2026-08-13',
  ]);
  assert.deepEqual(period('■청약신청 : ‘26. 12. 30. (수) 10:00 ~ 1. 2. (토) 23:00'), [
    '2026-12-30',
    '2027-01-02',
  ]);
  assert.deepEqual(period('청약 신청을 받습니다.'), ['2026-12-21', '2026-12-21']);
});

test('youth safe housing falls back to the address for the district and rejects a changed response', () => {
  const regions = (fields) => parseSocoBoard(socoBody([socoRow(fields)])).notices[0].regions;
  const content = '<p>■주택위치 : 서울특별시 구로구 경인로 1 (1호선 개봉역)</p>';
  assert.deepEqual(regions({ gubunCd: null, content }), ['서울특별시 구로구']);
  assert.deepEqual(regions({ gubunCd: null }), ['서울특별시']);
  assert.throws(() => parseSocoBoard({ resultList: [] }), /목록을 찾을 수 없습니다/);
  assert.throws(() => parseSocoBoard(socoBody([socoRow({ optn1: null })])), /공고일/);
});

test('youth safe housing pages are read until every row is older than the window', async (t) => {
  const pages = [];
  t.mock.method(globalThis, 'fetch', async (url, { method, body }) => {
    assert.equal(method, 'POST');
    const page = Number(body.get('pageIndex'));
    pages.push(page);
    return Response.json(
      socoBody([socoRow({ boardId: page, optn1: page < 3 ? '2026-12-17' : '2026-05-01' })], 9),
    );
  });
  const notices = await fetchSocoNotices('2026-06-01');
  assert.deepEqual(pages, [1, 2, 3]);
  assert.deepEqual(
    notices.map(({ slug }) => slug),
    ['soco-1', 'soco-2'],
  );
});

test('SH keeps one item when the same public youth safe housing round is on both boards', () => {
  const soco = (boardId, nttSj, optn2 = '1') =>
    parseSocoBoard(socoBody([socoRow({ boardId, nttSj, optn2 })])).notices[0];
  const second = soco(1, '[공공임대] 2026년 2차 청년안심주택 모집공고');
  const third = soco(2, '[공공임대] 2026년 3차 청년안심주택 모집공고');
  const tower = soco(3, '[민간임대] 상봉역 상봉생활 추가모집공고', '2');
  const sh = {
    slug: 'sh-9',
    officialSource: 'sh',
    kind: '임대',
    supplier: 'SH',
    title: '2026년 2차 청년안심주택(2026. 7. 31. 공고) 입주자 모집공고',
    officialUrl: 'https://www.i-sh.co.kr/view.do?seq=9',
    regions: ['서울특별시'],
  };
  const first = mergeNotices([], [], [sh, second, third, tower]).notices;
  const again = mergeNotices(first, [], [sh, second, third, tower]).notices;
  for (const notices of [first, again])
    assert.deepEqual(
      notices.map(({ slug, duplicateOf }) => [slug, duplicateOf]),
      [
        ['sh-9', undefined],
        ['soco-1', 'sh-9'],
        ['soco-2', undefined],
        ['soco-3', undefined],
      ],
    );
  assert.equal(first.find(({ slug }) => slug === 'soco-3').pdfStatus, 'pending');
});

test('a correction posted as a separate Myhome notice replaces its original', () => {
  const portal = (id) =>
    `https://www.myhome.go.kr/hws/portal/sch/selectLttotHouseDetailView.do?pblancId=${id}`;
  const notice = (id, title, fields) => ({
    slug: `sale-${id}`,
    kind: '분양',
    title,
    supplier: '광주광역시도시공사',
    regions: ['광주광역시 광산구'],
    announceDate: '2026-07-08',
    startsOn: '2026-07-08',
    endsOn: '2027-12-31',
    officialUrl: `https://www.gmcc.co.kr/board.es?list_no=${id}`,
    noticeStatus: '',
    ...fields,
  });
  const title = '선운지구다사로움 잔여세대 (선착순) 입주자 모집공고';
  const original = notice(1443, title);
  const corrected = notice(1525, `[정정공고]${title}`);
  const merge = (...notices) =>
    new Map(mergeNotices([], notices, []).notices.map((item) => [item.slug, item]));

  const merged = merge(original, corrected);
  assert.equal(merged.get('sale-1443').duplicateOf, 'sale-1525');
  assert.equal(merged.get('sale-1525').duplicateOf, undefined);
  assert.equal(merged.get('sale-1525').correctedNoticeUrl, portal(1443));
  assert.deepEqual(
    merged.get('sale-1525').aliases.map(({ slug }) => slug),
    ['sale-1443'],
  );
  // 다음 수집에서도 그대로다
  const again = new Map(
    mergeNotices([...merged.values()], [original, corrected], []).notices.map((item) => [
      item.slug,
      item,
    ]),
  );
  assert.equal(again.get('sale-1443').duplicateOf, 'sale-1525');
  assert.equal(again.get('sale-1525').duplicateOf, undefined);

  // 다른 날이나 다른 기관의 공고, 원공고를 하나로 고를 수 없는 경우는 잇지 않는다
  for (const others of [
    [notice(1443, title, { announceDate: '2026-06-01' })],
    [notice(1443, title, { supplier: '다른 공사' })],
    [original, notice(1444, title)],
    // LH 정정은 LH 화면의 정정 연결이 맡는다
    [notice(1443, title, { officialUrl: 'https://apply.lh.or.kr/lhapply/a.do?panId=1' })],
  ]) {
    const kept = merge(...others, corrected);
    assert.ok([...kept.values()].every(({ duplicateOf }) => !duplicateOf));
    assert.equal(kept.get('sale-1525').correctedNoticeUrl, undefined);
  }
});

test('an SH notice taken down and posted again the same day is listed once', () => {
  const sh = (id, fields) => ({
    slug: `sh-${id}`,
    officialSource: 'sh',
    kind: '임대',
    supplier: 'SH',
    title: '2026년 3차 청년안심주택(공공임대) 입주자 모집공고',
    announceDate: '2026-12-28',
    officialUrl: `https://www.i-sh.co.kr/view.do?seq=${id}`,
    regions: ['서울특별시'],
    ...fields,
  });
  const soco = parseSocoBoard(
    socoBody([
      socoRow({ boardId: 1, nttSj: '[공공임대] 2026년 3차 청년안심주택 모집공고', optn2: '1' }),
    ]),
  ).notices[0];
  const owners = (notices) =>
    Object.fromEntries(notices.map(({ slug, duplicateOf }) => [slug, duplicateOf]));
  const expected = { 'sh-10': 'sh-11', 'sh-11': undefined, 'soco-1': 'sh-11' };

  const first = mergeNotices([], [], [sh(10), soco]).notices;
  // 목록 순서와 무관하게 남은 글을 고른다
  const reposted = mergeNotices(first, [], [sh(11), soco]).notices.reverse();
  assert.deepEqual(owners(reposted), expected);
  // SH 조회가 실패한 날에도 다시 두 건이 되지 않는다
  assert.deepEqual(owners(mergeNotices(reposted, [], [soco]).notices), expected);

  // 두 글이 모두 게시 중이거나 공고일이 다르면 따로 둔다
  for (const [previous, current] of [
    [[sh(10)], [sh(10), sh(11)]],
    [[sh(10, { announceDate: '2026-11-28' })], [sh(11)]],
  ])
    assert.ok(mergeNotices(previous, [], current).notices.every((notice) => !notice.duplicateOf));
});
