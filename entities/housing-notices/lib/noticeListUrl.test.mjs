import assert from 'node:assert/strict';
import test from 'node:test';

import { noticeListUrl } from './noticeListUrl.ts';

const origin = 'https://apis.data.go.kr';
const myhome = `${origin}/1613000/HWSPR02/rsdtRcritNtcList?yearMtBegin=202606&yearMtEnd=202612&pageNo=1&numOfRows=100`;
const lh = `${origin}/B552555/lhLeaseNoticeInfo1/lhLeaseNoticeInfo1?PG_SZ=100&PAGE=1&UPP_AIS_TP_CD=05&PAN_ST_DT=20260628&PAN_ED_DT=20261225`;

test('accepts only the Myhome and LH notice lists', () => {
  for (const url of [myhome, myhome.replace('rsdtRcrit', 'ltRsdtRcrit'), lh])
    assert.equal(noticeListUrl(url), url);
});

test('drops every other parameter, including a service key', () => {
  assert.equal(noticeListUrl(`${myhome}&serviceKey=secret&x=1#y`), myhome);
});

test('rejects every other address', () => {
  for (const url of [
    null,
    '',
    'not a url',
    myhome.replace('https:', 'http:'),
    myhome.replace('https://', 'https://user:pw@'),
    myhome.replace('.go.kr', '.go.kr:8443'),
    myhome.replace('.go.kr', '.go.kr.example.com'),
    myhome.replace('rsdtRcritNtcList', 'other'),
    myhome.replace('&pageNo=1', ''),
    myhome.replace('pageNo=1', 'pageNo=1%26serviceKey=a'),
    lh.replace('PAGE=1', 'PAGE=x'),
  ])
    assert.equal(noticeListUrl(url), undefined, String(url));
});
