/** '서울특별시|서초구' → '서울 서초구' */
export function shortRegion(value: string) {
  const [province, district] = value.split('|');
  const short = province
    .replace(/(특별자치시|특별자치도|특별시|광역시)$/, '')
    .replace(/^(.{2})도$/, '$1');
  return district ? `${short} ${district}` : short;
}
