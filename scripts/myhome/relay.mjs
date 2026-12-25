/** 해외 서버(GitHub Actions)에서 열리지 않는 주소를 서울 리전의 사이트가 대신 받게 하는 요청 */
export function relayRequest(address) {
  const token = process.env.HOUSING_MUSE_TOKEN?.trim();
  if (!token) throw new Error('마이홈을 대신 받으려면 HOUSING_MUSE_TOKEN이 필요합니다.');
  const url = new URL(process.env.MYHOME_RELAY_URL);
  url.searchParams.set('url', String(address));
  return { url, headers: { authorization: `Bearer ${token}` } };
}

/** 공공데이터포털 공고 목록 요청. 중계를 쓰면 서비스 키를 보내지 않고 사이트가 붙인다. */
export function noticeListRequest(address, key) {
  if (process.env.MYHOME_RELAY_URL) return relayRequest(address);
  const url = new URL(address);
  url.searchParams.set('serviceKey', key);
  return { url };
}
