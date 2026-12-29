type Utm = { source: string; medium: string };

/** 밖으로 나가는 링크에 GA가 유입 경로로 읽는 꼬리표를 붙인다. 경로와 전체 주소를 모두 받는다. */
export function withUtm(href: string, { source, medium }: Utm): string {
  const [address, hash] = href.split('#', 2);
  const tags = new URLSearchParams({ utm_source: source, utm_medium: medium });
  return `${address}${address.includes('?') ? '&' : '?'}${tags}${hash ? `#${hash}` : ''}`;
}
