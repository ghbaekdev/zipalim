import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';

import { housingDocuments } from '../../entities/housing-notices/lib/housingDocuments.ts';
import { processPdf } from './document-files.mjs';
import { consolidateLhCorrections, discoverLhPdf } from './lh-corrections.mjs';
import { syncDocument } from './official-documents.mjs';
import { documentCandidates, documentReport, searchStart, sync } from './sync.mjs';

test('SH and GH use the shared PDF and spreadsheet cache with their official attachment links', async (t) => {
  const directory = await mkdtemp(path.join(tmpdir(), 'myhome-sync-test-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const pdf = Buffer.from('%PDF-test');
  const xlsx = Buffer.from('spreadsheet-test');
  const store = async (bytes, result, type) => {
    const hash = createHash('sha256').update(bytes).digest('hex');
    const dir = path.join(directory, 'pdfs', hash);
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, 'text.json'), JSON.stringify(result));
    await writeFile(path.join(dir, `original.${type}`), bytes);
    return hash;
  };
  const pdfHash = await store(pdf, { pageCount: 12, textPages: 1, pages: [] }, 'pdf');
  const sheetHash = await store(xlsx, { pageCount: null, textPages: 1, pages: [] }, 'xlsx');
  const sh = 'https://www.i-sh.co.kr/view.do?seq=313225';
  const shPdf =
    'https://www.i-sh.co.kr/main/com/file/innoFD.do?brdId=GS0401&seq=313225&fileTp=A&fileSeq=1';
  const gh = 'https://www.gh.or.kr/gh/announcement-of-salerental001.do?mode=view&articleNo=65397';
  const ghApply =
    'https://apply.gh.or.kr/sb/sr/sr7150/selectPbancDetailView.do?pbancKndCd=01&pbancNo=844';
  const ghPdf =
    'https://apply-cdn.gh.or.kr/sr/sr7150/selectFileDown.do?pbancNo=844&atchFileSn=1&atchFileDtlSn=4&mode=1';
  const ghXlsx = ghPdf.replace('DtlSn=4', 'DtlSn=5');
  t.mock.method(globalThis, 'fetch', async (input) => {
    switch (String(input)) {
      case sh:
        return new Response(`<script>initParam.downList = [
          {"brdId":"GS0401","seq":"313225","fileSeq":"1","fileTp":"A","oriFileNm":"신혼부부 입주자 모집 공고문.pdf"},
          {"brdId":"GS0401","seq":"313226","fileSeq":"2","fileTp":"A","oriFileNm":"정정 모집 공고문.pdf"}
        ];</script>`);
      case ghApply:
        return new Response(`<a href="${ghPdf}">모집공고문.pdf (1224499 Byte)</a>
          <a href="${ghPdf.replace('apply-cdn.gh.or.kr', 'untrusted.example')}">정정공고문.pdf</a>
          <a href="${ghXlsx}">공급대상주택목록.xlsx (4330 Byte)</a>`);
      case shPdf:
      case ghPdf:
        return new Response(pdf);
      case ghXlsx:
        return new Response(xlsx);
      default:
        assert.fail(`Unexpected address: ${input}`);
    }
  });

  const shResult = await syncDocument({ officialUrl: sh }, directory);
  assert.equal(shResult.pdfStatus, 'parsed');
  assert.equal(shResult.pdfHash, pdfHash);
  assert.equal(shResult.pdfPageCount, 12);

  const ghResult = await syncDocument({ officialUrl: gh, detailUrl: ghApply }, directory);
  assert.equal(ghResult.pdfStatus, 'parsed');
  assert.equal(ghResult.pdfHash, pdfHash);
  assert.equal(ghResult.resolvedOfficialUrl, ghApply);
  assert.deepEqual(ghResult.pdfAnnexes, [
    {
      title: '공급대상주택목록.xlsx',
      pdfUrl: ghXlsx,
      format: 'xlsx',
      pdfHash: sheetHash,
      pageCount: null,
    },
  ]);
});

test('PDF discovery follows the actual correction ID and ignores the static notice banner', () => {
  const html = `
    <span>정정 공고문이 있습니다.</span>
    <script>var currPanId = '0002'; var currPanKdCd = '02';</script>
    <a href="javascript:fileDownLoad('123');">입주자모집공고문.pdf</a>
    <a href="javascript:fileDownLoad('456');">팸플릿.pdf</a>`;
  const url = 'https://apply.lh.or.kr/lhapply/apply/wt/wrtanc/selectWrtancInfo.do?panId=0001';
  assert.deepEqual(discoverLhPdf(url, html), {
    correctionUrl: url.replace('0001', '0002') + '&panKdCd=02',
    cancelled: false,
    pdfUrl: 'https://apply.lh.or.kr/lhapply/lhFile.do?fileid=123',
  });
  assert.equal(discoverLhPdf(url, html.replace("'02'", "'01'")).correctionUrl, null);
});

test('LH lists of homes and prices for sale are annexes', () => {
  const html = `
    <a href="javascript:fileDownLoad('1');">매입임대잔여주택일반매각공고문(2026.06.10.).pdf</a>
    <a href="javascript:fileDownLoad('2');">붙임1_공급대상및공급가격(2026.06.10.기준).pdf</a>
    <a href="javascript:fileDownLoad('3');">붙임2_주택상태확인서,위임장.pdf</a>`;
  const { pdfUrl, annexes } = discoverLhPdf('https://apply.lh.or.kr/a.do?panId=1', html);
  assert.match(pdfUrl, /fileid=1$/);
  assert.deepEqual(
    annexes.map(({ title }) => title),
    ['붙임1_공급대상및공급가격(2026.06.10.기준).pdf'],
  );
});

test('parses identical PDF bytes once and parses a replacement at the same URL', async () => {
  const directory = await mkdtemp(path.join(tmpdir(), 'myhome-sync-test-'));
  let calls = 0;
  const parse = async () => {
    calls++;
    return { pageCount: 1 };
  };
  try {
    const first = await processPdf(directory, Buffer.from('%PDF-first'), parse);
    const repeated = await processPdf(directory, Buffer.from('%PDF-first'), parse);
    assert.deepEqual(repeated, first);
    assert.equal(calls, 1);
    const replacement = await processPdf(directory, Buffer.from('%PDF-replacement'), parse);
    assert.notEqual(replacement.hash, first.hash);
    assert.equal(calls, 2);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test('publishing preserves old notices and merges successful sources when GH is unavailable', async (t) => {
  const directory = await mkdtemp(path.join(tmpdir(), 'myhome-sync-test-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const previous = {
    fetchedAt: '2020-01-01T00:00:00.000Z',
    notices: [
      { slug: 'rent-1', title: 'Past notice', regions: [], pdfStatus: 'parsed' },
      { slug: 'gh-1', title: 'Past GH notice', regions: [], pdfStatus: 'manual' },
    ],
  };
  const env = {
    DATA_GO_KR_SERVICE_KEY: 'test-key',
    NEXT_PUBLIC_SUPABASE_URL: 'https://example.supabase.co',
    SUPABASE_SECRET_KEY: 'test-secret',
  };
  for (const [name, value] of Object.entries(env)) {
    const old = process.env[name];
    process.env[name] = value;
    t.after(() => {
      if (old === undefined) delete process.env[name];
      else process.env[name] = old;
    });
  }

  let published;
  let failRead = false;
  t.mock.method(globalThis, 'fetch', async (input, options) => {
    const url = new URL(input);
    if (url.hostname === 'apis.data.go.kr') {
      if (url.pathname.includes('lhLeaseNoticeInfo1')) {
        const dsList =
          url.searchParams.get('UPP_AIS_TP_CD') === '06'
            ? [
                {
                  PAN_ID: '0000061000',
                  PAN_NM: '공공임대 입주자 모집공고',
                  PAN_DT: '20261125',
                  UPP_AIS_TP_CD: '06',
                  AIS_TP_CD: '08',
                  CCR_CNNT_SYS_DS_CD: '03',
                  ALL_CNT: '1',
                },
              ]
            : [];
        return Response.json([{}, { resHeader: [{ SS_CODE: 'Y' }], dsList }]);
      }
      const item = url.pathname.endsWith('/rsdtRcritNtcList')
        ? [
            {
              pblancId: 2,
              pblancNm: 'New notice',
              url: 'https://apply.lh.or.kr/test?panId=0000061000',
            },
          ]
        : [];
      return Response.json({
        response: { header: { resultCode: '00' }, body: { totalCount: item.length, item } },
      });
    }
    if (url.hostname === 'housing.seoul.go.kr') {
      const row = url.pathname.includes('publicLease')
        ? `<tr><td>1</td><td>행복주택</td><td>신혼부부 입주자 모집</td><td>2099-01-01</td><td>-</td><td>모집중</td><td>공급부</td><td><a href="https://www.i-sh.co.kr/view.do?seq=12345">공고</a></td></tr>`
        : '';
      return new Response(
        `<table><thead><tr><th>공고게시일</th></tr></thead><tbody>${row}</tbody></table>`,
      );
    }
    if (url.hostname === 'www.i-sh.co.kr')
      return new Response(
        `<table><tr><td class="cont"><p>접수기간 : 2099.01.02 ~ 2099.01.03</p></td></tr></table>`,
      );
    if (url.hostname.endsWith('.gh.or.kr')) return new Response(null, { status: 503 });
    if (options.method === 'GET') {
      assert.equal(url.pathname, '/rest/v1/myhome_catalog');
      if (failRead) return Response.json({ message: 'Access denied' }, { status: 403 });
      return Response.json([
        { snapshot: previous, write_revision: '11111111-1111-4111-8111-111111111111' },
      ]);
    }
    assert.equal(options.method, 'POST');
    assert.equal(url.pathname, '/rest/v1/rpc/replace_myhome_catalog');
    const body = JSON.parse(options.body);
    assert.equal(body.expected_revision, '11111111-1111-4111-8111-111111111111');
    published = body.next_snapshot;
    return Response.json('22222222-2222-4222-8222-222222222222');
  });

  await sync(directory, 0, true, []);
  assert.deepEqual(
    published?.notices.find(({ slug }) => slug === 'rent-1'),
    previous.notices[0],
  );
  assert.equal(
    published?.notices.find(({ slug }) => slug === 'rent-2')?.title,
    '공공임대 입주자 모집공고',
  );
  assert.equal(
    published?.notices.some(({ slug }) => slug === 'lh-0000061000'),
    false,
  );
  assert.equal(published?.notices.find(({ slug }) => slug === 'sh-12345')?.endsOn, '2099-01-03');
  assert.deepEqual(
    published?.notices.find(({ slug }) => slug === 'gh-1'),
    previous.notices[1],
  );

  published = undefined;
  failRead = true;
  await assert.rejects(sync(directory, 0, true, []), /마이홈 게시 목록 조회 실패/);
  assert.equal(published, undefined);
});

test('LH explicitly linked revisions collapse to the latest notice before PDF processing', async (t) => {
  const notice = (id, status, title = '수원당수 행복주택 모집공고') => ({
    slug: 'rent-' + id,
    title,
    kind: '임대',
    officialSource: 'lh',
    officialUrl: 'https://apply.lh.or.kr/detail?panId=' + id,
    noticeStatus: status,
  });
  const original = notice('1108', '정정공고중');
  const intermediate = notice('1119', '정정공고중');
  const latest = notice('1149', '공고중');
  const unrelated = notice('1150', '공고중');
  const complex = { ...original, slug: 'rent-complex', title: '별도 단지 모집' };
  const all = [original, intermediate, latest, unrelated, complex];
  t.mock.method(globalThis, 'fetch', async (input) => {
    const id = new URL(input).searchParams.get('panId');
    return new Response(
      `<script>var currPanId = '${id === '1108' ? '1119' : '1149'}'; var currPanKdCd = '02';</script>`,
    );
  });
  await consolidateLhCorrections(all, new Set(all.map((n) => n.slug)));
  assert.equal(original.duplicateOf, latest.slug);
  assert.equal(intermediate.duplicateOf, latest.slug);
  assert.equal(latest.duplicateOf, undefined);
  assert.equal(unrelated.duplicateOf, undefined);
  assert.equal(complex.duplicateOf, undefined);

  delete original.duplicateOf;
  delete intermediate.duplicateOf;
  await consolidateLhCorrections(all, new Set());
  assert.equal(original.duplicateOf, latest.slug);
});

test('an original that only Myhome still lists collapses into the correction found with its PDF', async () => {
  const address = (id) => 'https://apply.lh.or.kr/detail?panId=' + id;
  const original = {
    slug: 'rent-21661',
    title: '2026 하남시 장기전세 예비입주자 모집공고',
    noticeStatus: '일반공고',
    officialUrl: address('1173'),
    resolvedOfficialUrl: address('1192') + '&panKdCd=02',
    documentRevision: 'lh:1192',
  };
  const latest = {
    slug: 'rent-21662',
    title: '[정정공고]2026 하남시 장기전세 예비입주자 모집공고',
    noticeStatus: '공고중',
    officialUrl: address('1192'),
  };
  await consolidateLhCorrections([original, latest], new Set());
  assert.equal(original.duplicateOf, 'rent-21662');
  assert.equal(latest.duplicateOf, undefined);

  const alone = { ...original, duplicateOf: undefined, pdfStatus: 'parsed' };
  await consolidateLhCorrections([alone], new Set());
  assert.equal(alone.duplicateOf, undefined);
  assert.equal(alone.pdfStatus, 'parsed');
});

test('LH lists housing annexes from the same official notice without confusing them with the body', () => {
  const url = 'https://apply.lh.or.kr/lhapply/apply/wt/wrtanc/selectWrtancInfo.do?panId=1';
  const html = `<a href="javascript:fileDownLoad('123');">입주자모집공고문.pdf</a>
    <a href="javascript:fileDownLoad('456');">붙임 공급주택목록.pdf</a>
    <a href="javascript:fileDownLoad('457');">공급대상주택목록.xlsx</a>
    <a href="javascript:fileDownLoad('789');">팸플릿.pdf</a>`;
  assert.deepEqual(discoverLhPdf(url, html).annexes, [
    {
      title: '붙임 공급주택목록.pdf',
      pdfUrl: 'https://apply.lh.or.kr/lhapply/lhFile.do?fileid=456',
    },
    {
      title: '공급대상주택목록.xlsx',
      pdfUrl: 'https://apply.lh.or.kr/lhapply/lhFile.do?fileid=457',
      format: 'xlsx',
    },
  ]);
});

test('official LH correction is recorded when the corrected PDF cannot be fetched', async (t) => {
  const original = 'https://apply.lh.or.kr/detail?panId=1';
  const corrected = 'https://apply.lh.or.kr/detail?panId=2&panKdCd=02';
  t.mock.method(globalThis, 'fetch', async (input) => {
    const url = new URL(input);
    if (url.searchParams.has('fileid')) return new Response('', { status: 404 });
    return new Response(
      url.searchParams.get('panId') === '1'
        ? "<script>var currPanId = '2'; var currPanKdCd = '02';</script>"
        : '<a href="javascript:fileDownLoad(\'300\');">정정 모집공고문.pdf</a>',
    );
  });
  const result = await syncDocument({ officialUrl: original }, '/tmp');
  assert.equal(result.pdfStatus, 'correction_pending');
  assert.equal(result.resolvedOfficialUrl, corrected);
  assert.equal(result.pdfHash, null);
});

test('an already verified document survives a temporary fetch failure', async () => {
  const { recordDocumentFailure } = await import('./sync.mjs');
  const notice = { slug: 'rent-1', pdfStatus: 'parsed', pdfHash: 'previous', endsOn: '2026-12-08' };
  recordDocumentFailure(notice, '2026-12-06T01:00:00Z');
  assert.equal(notice.pdfStatus, 'parsed');
  assert.equal(notice.pdfHash, 'previous');
  assert.equal(notice.documentFailedAt, '2026-12-06T01:00:00Z');
});

test('the original LH page cannot undo a previously verified correction link', async (t) => {
  const original = 'https://apply.lh.or.kr/detail?panId=1';
  const corrected = 'https://apply.lh.or.kr/detail?panId=2&panKdCd=02';
  t.mock.method(globalThis, 'fetch', async (input) => {
    if (String(input) === original)
      return new Response('<a href="javascript:fileDownLoad(\'100\');">모집공고문.pdf</a>');
    assert.equal(String(input), corrected);
    return new Response('', { status: 503 });
  });
  const result = await syncDocument(
    {
      officialUrl: original,
      resolvedOfficialUrl: corrected,
      documentRevision: 'lh:2',
    },
    tmpdir(),
  );
  assert.equal(result.resolvedOfficialUrl, corrected);
  assert.equal(result.pdfStatus, 'correction_pending');
});

test('reads the official Myhome attachment identifier and ignores off-domain files', async () => {
  const { discoverBoardPdf } = await import('./provider-documents.mjs');
  const result = discoverBoardPdf(
    'https://m.myhome.go.kr/details?pblancId=10',
    `<table><tr><th>공고문</th><td>
      <a href="javascript:fnDownFile('file123', '1')">세부사항 안내문.pdf</a>
      <a href="https://example.com/모집공고문.pdf">외부 모집공고.pdf</a>
    </td></tr></table>`,
    'myhome',
  );
  assert.equal(
    result.pdfUrl,
    'https://m.myhome.go.kr/hws/com/fms/cvplFileDownload.do?atchFileId=file123&fileSn=1',
  );
});

test('keeps the filename when a GH attachment repeats the link as an image button', async () => {
  const { discoverBoardPdf } = await import('./provider-documents.mjs');
  const publicUrl = 'https://apply.gh.or.kr/sb/sr/sr7150/selectPbancDetailView.do?pbancNo=928';
  const file = 'https://apply-cdn.gh.or.kr/sr/sr7150/selectFileDown.do?pbancNo=928&atchFileDtlSn=2';
  const result = discoverBoardPdf(
    publicUrl,
    `<a href="${file}">대곡역두산위브_예비입주자_모집공고_확인.pdf (1017579 Byte)</a>
    <a href="${file}"><img alt="첨부파일 다운로드 버튼"></a>`,
    'gh',
  );
  assert.equal(result.pdfUrl, file);
});

test('downloads duplicate official GH PDF links and requires identical bytes before choosing one', async (t) => {
  const directory = await mkdtemp(path.join(tmpdir(), 'myhome-duplicate-body-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const body = Buffer.from('%PDF-official-body');
  const publicUrl = 'https://apply.gh.or.kr/sb/sr/sr7155/selectPbancDetailView.do?pbancNo=852';
  const file = (id) =>
    `https://apply-cdn.gh.or.kr/sr/sr7155/selectFileDown.do?pbancNo=852&atchFileDtlSn=${id}`;
  let secondBody = body;
  const { hash } = await processPdf(directory, body, async () => ({ pageCount: 1, textPages: 1 }));
  t.mock.method(globalThis, 'fetch', async (input) => {
    switch (String(input)) {
      case publicUrl:
        return new Response(`<a href="${file(2)}">입주자 추가 모집 공고문.pdf</a>
          <a href="${file(4)}">입주자 추가 모집 공고문.pdf</a>`);
      case file(2):
        return new Response(body);
      case file(4):
        return new Response(secondBody);
      default:
        assert.fail(`Unexpected address: ${input}`);
    }
  });
  const duplicate = await syncDocument({ officialUrl: publicUrl }, directory);
  assert.equal(duplicate.pdfHash, hash);

  secondBody = Buffer.from('%PDF-conflicting-body');
  const conflict = await syncDocument({ officialUrl: publicUrl }, directory);
  assert.equal(conflict.pdfStatus, 'unavailable');
  assert.equal(conflict.pdfHash, null);
});

const lhPage = 'https://apply.lh.or.kr/detail?panId=1';
const lhFile = 'https://apply.lh.or.kr/lhapply/lhFile.do?fileid=100';
const blockedFile = (headers) => async (input, options) => {
  if (String(input) === lhPage)
    return new Response('<a href="javascript:fileDownLoad(\'100\');">모집공고문.pdf</a>');
  assert.equal(String(input), lhFile);
  return options.method === 'HEAD'
    ? new Response(null, { headers })
    : new Response('', { status: 403 });
};

test('a blocked download is identified by its address and size', async (t) => {
  t.mock.method(globalThis, 'fetch', blockedFile({ 'content-length': '1024' }));
  const result = await syncDocument({ officialUrl: lhPage }, tmpdir());
  assert.equal(result.pdfStatus, 'linked');
  assert.equal(result.pdfUrl, lhFile);
  assert.equal(result.pdfPageCount, null);
  assert.equal(result.pdfHash, createHash('sha256').update(`${lhFile}|1024`).digest('hex'));
});

test('a blocked download of unknown size or of an already verified file is a failure', async (t) => {
  t.mock.method(globalThis, 'fetch', blockedFile({}));
  await assert.rejects(syncDocument({ officialUrl: lhPage }, tmpdir()), /403/);
  t.mock.method(globalThis, 'fetch', blockedFile({ 'content-length': '1024' }));
  const verified = { officialUrl: lhPage, pdfStatus: 'parsed', pdfUrl: lhFile, pdfHash: 'known' };
  await assert.rejects(syncDocument(verified, tmpdir()), /403/);
});

test('a notice published only as HWP keeps the reason', async (t) => {
  const sh = 'https://www.i-sh.co.kr/view.do?seq=1';
  t.mock.method(globalThis, 'fetch', async (input) =>
    String(input) === sh
      ? new Response(`<script>initParam.downList = [
          {"brdId":"GS0401","seq":"1","fileSeq":"1","fileTp":"A","oriFileNm":"입주자 모집공고문.hwpx"},
          {"brdId":"GS0401","seq":"1","fileSeq":"2","fileTp":"A","oriFileNm":"평면도.pdf"}
        ];</script>`)
      : new Response('<a href="javascript:fileDownLoad(\'7\');">모집공고문.hwp</a>'),
  );
  for (const officialUrl of [sh, lhPage]) {
    const result = await syncDocument({ officialUrl }, tmpdir());
    assert.equal(result.pdfStatus, 'unavailable');
    assert.equal(result.documentIssue, 'HWP 공고문만 있어요.');
  }
});

test('downloads documents only for target notices that were not checked today', () => {
  const now = new Date('2026-12-12T16:07:00+09:00');
  const notice = (slug, fields) => ({
    slug,
    regions: ['서울특별시 강동구'],
    announceDate: '2026-12-10',
    startsOn: null,
    endsOn: '2026-12-20',
    pdfStatus: 'pending',
    ...fields,
  });
  const parsed = { pdfStatus: 'parsed', pdfPageCount: 3 };
  const notices = [
    notice('new'),
    notice('busan', { regions: ['부산광역시'] }),
    notice('closed', { endsOn: '2026-12-11' }),
    notice('manual', { pdfStatus: 'manual' }),
    notice('today', { ...parsed, checkedAt: '2026-12-11T15:30:00Z' }),
    notice('yesterday', { ...parsed, checkedAt: '2026-12-11T14:30:00Z' }),
    notice('uncounted', { pdfStatus: 'parsed', checkedAt: '2026-12-12T01:00:00Z' }),
    notice('failed', { pdfStatus: 'failed', checkedAt: '2026-12-12T01:00:00Z' }),
    notice('retry', {
      ...parsed,
      checkedAt: '2026-12-11T01:00:00Z',
      documentFailedAt: '2026-12-12T01:00:00Z',
    }),
    notice('unseen'),
  ];
  const touched = new Set(notices.map(({ slug }) => slug));
  touched.delete('unseen');
  assert.deepEqual(
    documentCandidates(notices, touched, now)
      .map(({ slug }) => slug)
      .sort(),
    ['busan', 'failed', 'new', 'retry', 'uncounted', 'yesterday'],
  );
});

test('an open notice older than the search range is still checked', () => {
  const now = new Date('2026-12-25T14:00:00+09:00');
  const notice = (slug, fields) => ({
    slug,
    kind: '분양',
    regions: ['경상북도 구미시'],
    announceDate: '2026-06-09',
    startsOn: null,
    endsOn: '2027-05-31',
    pdfStatus: 'pending',
    ...fields,
  });
  const notices = [
    notice('old'),
    notice('closed', { endsOn: '2026-12-24' }),
    // 조회 범위 안인데 나오지 않은 공고는 내려갔을 수 있다
    notice('gone', { announceDate: '2026-07-01' }),
  ];
  assert.equal(searchStart(now), '2026-07-01');
  assert.deepEqual(
    documentCandidates(notices, new Set(), now).map(({ slug }) => slug),
    ['old'],
  );
});

test('a separate Myhome correction carries the original document', async (t) => {
  const directory = await mkdtemp(path.join(tmpdir(), 'myhome-sync-test-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const page = (id) =>
    `https://www.myhome.go.kr/hws/portal/sch/selectLttotHouseDetailView.do?pblancId=${id}`;
  const file = (id) =>
    `https://www.myhome.go.kr/hws/com/fms/cvplFileDownload.do?atchFileId=${id}&fileSn=1`;
  const hashes = {};
  for (const id of ['aaa', 'bbb']) {
    const bytes = Buffer.from(`%PDF-${id}`);
    hashes[id] = createHash('sha256').update(bytes).digest('hex');
    const dir = path.join(directory, 'pdfs', hashes[id]);
    await mkdir(dir, { recursive: true });
    await writeFile(
      path.join(dir, 'text.json'),
      JSON.stringify({ pageCount: 3, textPages: 3, pages: [] }),
    );
    await writeFile(path.join(dir, 'original.pdf'), bytes);
  }
  let originalFails = false;
  t.mock.method(globalThis, 'fetch', async (input) => {
    const url = String(input);
    if (url === page(1525))
      return new Response(
        `<a onclick="fnDownFile('aaa', '1')" href="javascript:fnDownFile('aaa', '1')">(공고문)입주자 모집 공고문(정정).pdf</a>`,
      );
    if (url === page(1443) && originalFails) return new Response('', { status: 500 });
    if (url === page(1443))
      return new Response(
        `<a href="javascript:fnDownFile('bbb', '1')">(공고문)입주자 모집 공고문.pdf</a>`,
      );
    if (url === file('aaa')) return new Response(Buffer.from('%PDF-aaa'));
    if (url === file('bbb')) return new Response(Buffer.from('%PDF-bbb'));
    assert.fail(`Unexpected address: ${url}`);
  });
  const notice = { slug: 'sale-1525', officialUrl: page(1525), correctedNoticeUrl: page(1443) };
  const result = await syncDocument(notice, directory);
  assert.equal(result.pdfHash, hashes.aaa);
  assert.equal(result.pdfOriginalPending, false);
  assert.equal(result.pdfAnnexPending, false);
  assert.deepEqual(result.pdfAnnexes, [
    { title: '정정 전 공식 공고문', pdfUrl: file('bbb'), pdfHash: hashes.bbb, pageCount: 3 },
  ]);
  // 원공고를 모르거나 받지 못하면 지금처럼 보류한다
  const alone = await syncDocument({ ...notice, correctedNoticeUrl: undefined }, directory);
  assert.equal(alone.pdfOriginalPending, true);
  originalFails = true;
  assert.equal((await syncDocument(notice, directory)).pdfOriginalPending, true);
});

test('checks corrections first, then the notices not checked yet, in every region', () => {
  const now = new Date('2026-12-12T16:07:00+09:00');
  const notice = (slug, fields) => ({
    slug,
    kind: '임대',
    regions: ['서울특별시 강동구'],
    announceDate: '2026-12-10',
    startsOn: null,
    endsOn: '2026-12-20',
    pdfStatus: 'pending',
    ...fields,
  });
  const notices = [
    notice('busan', { kind: '분양', regions: ['부산광역시'], pdfStatus: 'correction_pending' }),
    notice('seoul-sale', { kind: '분양' }),
    notice('checked', { pdfStatus: 'failed', checkedAt: '2026-12-12T01:00:00Z' }),
  ];
  const touched = new Set(notices.map(({ slug }) => slug));
  assert.deepEqual(
    documentCandidates(notices, touched, now).map(({ slug }) => slug),
    ['busan', 'seoul-sale', 'checked'],
  );
});

test('reports how many target documents each agency provided', () => {
  const now = new Date('2026-12-12T16:07:00+09:00');
  const notice = (fields) => ({
    regions: ['경기도'],
    announceDate: '2026-12-10',
    startsOn: null,
    endsOn: null,
    ...fields,
  });
  const report = documentReport(
    [
      notice({
        slug: 'sh-1',
        officialSource: 'sh',
        pdfStatus: 'parsed',
        pdfUrl: 'https://a',
        pdfHash: 'a',
      }),
      notice({
        slug: 'sh-2',
        officialSource: 'sh',
        pdfStatus: 'unavailable',
        documentIssue: 'HWP 공고문만 있어요.',
      }),
      notice({ slug: 'rent-1', pdfStatus: 'failed', documentIssue: '공식 문서 HTTP 403' }),
      notice({ slug: 'gh-1', officialSource: 'gh', pdfStatus: 'parsed', regions: ['부산광역시'] }),
    ],
    now,
  );
  assert.deepEqual(report.counts, {
    sh: { target: 2, ready: 1, linked: 0 },
    myhome: { target: 1, ready: 0, linked: 0 },
    gh: { target: 1, ready: 0, linked: 0 },
  });
  assert.deepEqual(report.missing, [
    { slug: 'sh-2', status: 'unavailable', reason: 'HWP 공고문만 있어요.' },
    { slug: 'rent-1', status: 'failed', reason: '공식 문서 HTTP 403' },
    { slug: 'gh-1', status: 'parsed', reason: '공고문 PDF를 찾지 못했어요.' },
  ]);
});

test('an attachment over the size limit is linked while the notice body stays verified', async (t) => {
  const directory = await mkdtemp(path.join(tmpdir(), 'myhome-large-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const body = Buffer.from('%PDF-body');
  const { hash } = await processPdf(directory, body, async () => ({ pageCount: 2, textPages: 2 }));
  const size = String(40 * 1024 * 1024);
  t.mock.method(globalThis, 'fetch', async (input) => {
    if (String(input) === lhPage)
      return new Response(`<a href="javascript:fileDownLoad('100');">모집공고문.pdf</a>
        <a href="javascript:fileDownLoad('200');">공급주택목록.pdf</a>`);
    return String(input) === lhFile
      ? new Response(body)
      : new Response('', { headers: { 'content-length': size } });
  });
  const result = await syncDocument({ officialUrl: lhPage }, directory);
  assert.equal(result.pdfStatus, 'parsed');
  assert.equal(result.pdfHash, hash);
  assert.equal(result.pdfAnnexPending, false);
  assert.equal(result.pdfAnnexes[0].pageCount, null);
});

test('a recruitment poster does not compete with the notice', async () => {
  const { discoverBoardPdf } = await import('./provider-documents.mjs');
  const page = 'https://www.gh.or.kr/gh/announcement-of-salerental001.do?mode=view&articleNo=65404';
  const file = (id) => page.replace('mode=view', 'mode=download') + '&attachNo=' + id;
  const result = discoverBoardPdf(
    page,
    `<a href="${file(1)}">26년 2차 매입임대 예비입주자 모집공고(26.11.30)_ 게시용.pdf</a>
     <a href="${file(2)}">26년 매입임대주 입주자 모집 공고 포스터 (게시용).pdf</a>`,
    'gh',
  );
  assert.equal(result.pdfUrl, file(1));
});

test('an LH housing list named "공급_목록" is an annex, and the QnA is not', () => {
  const link = (id, title) => `<a href="javascript:fileDownLoad('${id}');">${title}</a>`;
  const { pdfUrl, annexes } = discoverLhPdf(
    'https://apply.lh.or.kr/a.do?panId=1',
    [
      link('100', '01_(청년매입임대)표준입주자모집공고문_MyMy서비스_261201.pdf'),
      link('200', '01_청년매입임대_QnA_261201.pdf'),
      link('300', '부산동부권주거복지지사_매입임대주택_공급_목록(`26.12)_청년.xlsx'),
    ].join(''),
  );
  assert.ok(pdfUrl.endsWith('=100'));
  assert.deepEqual(
    annexes.map(({ pdfUrl, format }) => [pdfUrl.split('=')[1], format]),
    [['300', 'xlsx']],
  );
});

test('an HWP-only notice lists its HWP notices with the page they came from', async () => {
  const { discoverBoardPdf } = await import('./provider-documents.mjs');
  const page = 'https://www.gh.or.kr/gh/announcement-of-salerental001.do?mode=view&articleNo=65449';
  const board = discoverBoardPdf(
    page,
    `<a href="?mode=download&amp;articleNo=65449&amp;attachNo=1">다운로드<span>(261211)_구리역_모집공고.hwp </span></a>
     <a href="?mode=download&amp;articleNo=65449&amp;attachNo=2">다운로드<span>(261211)_대곡역_모집공고.hwp</span></a>
     <a href="?mode=download&amp;articleNo=65449&amp;attachNo=3">다운로드<span>신청서 서식.hwp</span></a>`,
    'gh',
  );
  assert.deepEqual(board.hwpFiles, [
    {
      title: '(261211)_구리역_모집공고',
      url: `${page.replace('mode=view', 'mode=download')}&attachNo=1`,
      referer: page,
    },
    {
      title: '(261211)_대곡역_모집공고',
      url: `${page.replace('mode=view', 'mode=download')}&attachNo=2`,
      referer: page,
    },
  ]);

  const lh = discoverLhPdf(
    lhPage,
    `<a href="javascript:fileDownLoad('7');">모집공고문.hwp</a>
     <a href="javascript:fileDownLoad('8');">정정 모집공고문.hwp</a>`,
  );
  assert.deepEqual(lh.hwpFiles, [
    {
      title: '정정 모집공고문',
      url: 'https://apply.lh.or.kr/lhapply/lhFile.do?fileid=8',
      referer: lhPage,
    },
  ]);

  const withPdf = discoverBoardPdf(
    page,
    `<a href="/files/a.pdf">입주자 모집공고문.pdf</a><a href="/files/a.hwp">입주자 모집공고문.hwp</a>`,
    'gh',
  );
  assert.equal(withPdf.hwpFiles, undefined);
});

const hwpBoard = async (t) => {
  const directory = await mkdtemp(path.join(tmpdir(), 'myhome-hwp-test-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const previous = process.env.NEXT_PUBLIC_SUPABASE_URL;
  process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://project.supabase.co';
  t.after(() => {
    if (previous === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    else process.env.NEXT_PUBLIC_SUPABASE_URL = previous;
  });
  const page = 'https://www.gh.or.kr/gh/announcement-of-salerental001.do?mode=view&articleNo=65449';
  const download = (number) => `${page.replace('mode=view', 'mode=download')}&attachNo=${number}`;
  const converted = (name) =>
    `https://project.supabase.co/storage/v1/object/public/housing-documents/${name}.pdf`;
  const files = {
    [download(1)]: Buffer.from('hwp-one'),
    [download(2)]: Buffer.from('hwp-two'),
    [converted('one')]: Buffer.from('%PDF-one'),
    [converted('two')]: Buffer.from('%PDF-two'),
  };
  const hashes = {};
  for (const name of ['one', 'two']) {
    const hash = createHash('sha256').update(files[converted(name)]).digest('hex');
    await mkdir(path.join(directory, 'pdfs', hash), { recursive: true });
    await writeFile(
      path.join(directory, 'pdfs', hash, 'text.json'),
      JSON.stringify({ pageCount: name === 'one' ? 45 : 43, textPages: 40, pages: [] }),
    );
    hashes[name] = hash;
  }
  t.mock.method(globalThis, 'fetch', async (input) => {
    const address = String(input);
    if (address === page)
      return new Response(
        `<a href="?mode=download&amp;articleNo=65449&amp;attachNo=1">다운로드<span>구리역_모집공고.hwp</span></a>
         <a href="?mode=download&amp;articleNo=65449&amp;attachNo=2">다운로드<span>대곡역_모집공고.hwp</span></a>`,
      );
    if (files[address]) return new Response(files[address]);
    return assert.fail(`Unexpected address: ${input}`);
  });
  return { directory, page, converted, hashes };
};

test('an HWP-only notice is verified from the PDFs converted from its HWP notices', async (t) => {
  const { directory, page, converted, hashes } = await hwpBoard(t);
  const received = [];
  const convert = async (bytes) => {
    received.push(bytes.toString());
    return converted(bytes.toString() === 'hwp-one' ? 'one' : 'two');
  };
  const result = await syncDocument({ officialUrl: page }, directory, undefined, convert);
  assert.deepEqual(received, ['hwp-one', 'hwp-two']);
  assert.equal(result.pdfStatus, 'parsed');
  assert.equal(result.pdfConverted, true);
  assert.equal(result.documentIssue, undefined);
  assert.equal(result.pdfUrl, converted('one'));
  assert.equal(result.pdfHash, hashes.one);
  assert.equal(result.pdfPageCount, 45);
  assert.deepEqual(result.pdfAnnexes, [
    { title: '대곡역_모집공고', pdfUrl: converted('two'), pdfHash: hashes.two, pageCount: 43 },
  ]);
  assert.equal(result.pdfAnnexPending, false);
  assert.equal(result.resolvedOfficialUrl, page);
});

test('an HWP notice that cannot be converted stays unavailable with the reason', async (t) => {
  const { directory, page } = await hwpBoard(t);
  t.mock.method(console, 'warn', () => {});
  const result = await syncDocument({ officialUrl: page }, directory, undefined, async () => {
    throw new Error('soffice not found');
  });
  assert.equal(result.pdfStatus, 'unavailable');
  assert.equal(result.pdfUrl, null);
  assert.equal(result.pdfConverted, undefined);
  assert.equal(result.documentIssue, 'HWP 공고문을 PDF로 바꾸지 못했어요.');
});

test('a PDF notice is not marked as converted', async (t) => {
  t.mock.method(globalThis, 'fetch', blockedFile({ 'content-length': '1024' }));
  const result = await syncDocument({ officialUrl: lhPage }, tmpdir(), undefined, async () =>
    assert.fail('must not convert'),
  );
  assert.equal(result.pdfStatus, 'linked');
  assert.equal(result.pdfConverted, undefined);
});

const ghPdfBoard = async (t, titles) => {
  const directory = await mkdtemp(path.join(tmpdir(), 'myhome-gh-pdfs-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const page = 'https://www.gh.or.kr/gh/announcement-of-salerental001.do?mode=view&articleNo=65477';
  const download = (number) => `${page.replace('mode=view', 'mode=download')}&attachNo=${number}`;
  const files = new Map();
  const hashes = [];
  for (const index of titles.keys()) {
    const bytes = Buffer.from(`%PDF-${index + 1}`);
    files.set(download(index + 1), bytes);
    const parse = async () => ({ pageCount: 40 + index, textPages: 40, pages: [] });
    hashes.push((await processPdf(directory, bytes, parse)).hash);
  }
  const links = titles.map(
    (title, index) =>
      `<a href="?mode=download&amp;articleNo=65477&amp;attachNo=${index + 1}">다운로드<span>${title} </span></a>`,
  );
  t.mock.method(globalThis, 'fetch', async (input) => {
    if (String(input) === page) return new Response(links.join(''));
    const bytes = files.get(String(input));
    return bytes ? new Response(bytes) : assert.fail(`Unexpected address: ${input}`);
  });
  return { directory, page, download, hashes };
};

for (const [name, suffix] of [
  ['corrected notices', '_수정'],
  ['notices', ''],
]) {
  test(`a GH post with one PDF per complex keeps every one of its ${name}`, async (t) => {
    const { directory, page, download, hashes } = await ghPdfBoard(t, [
      `구리역_모집공고${suffix}.pdf`,
      `초지역_모집공고${suffix}.pdf`,
    ]);
    const result = await syncDocument({ slug: 'gh-65477', officialUrl: page }, directory);
    assert.equal(result.pdfStatus, 'parsed');
    assert.equal(result.pdfUrl, download(1));
    assert.equal(result.pdfHash, hashes[0]);
    assert.deepEqual(result.pdfAnnexes, [
      {
        title: `초지역_모집공고${suffix}`,
        pdfUrl: download(2),
        pdfHash: hashes[1],
        pageCount: 41,
      },
    ]);
    assert.equal(housingDocuments({ slug: 'gh-65477', title: '공고', ...result }).length, 2);
  });
}

test('a GH post that mixes several corrections with other notices stays pending', async (t) => {
  const { directory, page } = await ghPdfBoard(t, [
    '구리역_모집공고.pdf',
    '구리역_모집공고_수정.pdf',
    '초지역_모집공고_수정.pdf',
  ]);
  const result = await syncDocument({ slug: 'gh-65477', officialUrl: page }, directory);
  assert.equal(result.pdfStatus, 'correction_pending');
  assert.equal(result.pdfUrl, null);
});
