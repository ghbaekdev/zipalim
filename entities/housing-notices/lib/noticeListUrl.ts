const API_ORIGIN = 'https://apis.data.go.kr';

const myhomeFields = {
  yearMtBegin: /^\d{6}$/,
  yearMtEnd: /^\d{6}$/,
  pageNo: /^\d+$/,
  numOfRows: /^\d+$/,
};

const lists: Record<string, Record<string, RegExp>> = {
  '/1613000/HWSPR02/rsdtRcritNtcList': myhomeFields,
  '/1613000/HWSPR02/ltRsdtRcritNtcList': myhomeFields,
  '/B552555/lhLeaseNoticeInfo1/lhLeaseNoticeInfo1': {
    PG_SZ: /^\d+$/,
    PAGE: /^\d+$/,
    UPP_AIS_TP_CD: /^\d{2}$/,
    PAN_ST_DT: /^\d{8}$/,
    PAN_ED_DT: /^\d{8}$/,
  },
};

/** 대신 받아도 되는 마이홈·LH 공고 목록 주소만 필요한 값으로 다시 만든다. 서비스 키는 넣지 않는다. */
export function noticeListUrl(value: string | null) {
  if (!value || !URL.canParse(value)) return undefined;
  const url = new URL(value);
  const fields = Object.hasOwn(lists, url.pathname) ? lists[url.pathname] : undefined;
  if (url.origin !== API_ORIGIN || url.username || url.password || !fields) return undefined;
  const list = new URL(url.pathname, API_ORIGIN);
  for (const [name, pattern] of Object.entries(fields)) {
    const field = url.searchParams.get(name);
    if (!field || !pattern.test(field)) return undefined;
    list.searchParams.set(name, field);
  }
  return list.href;
}
