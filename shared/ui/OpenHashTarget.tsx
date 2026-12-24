'use client';

import { useEffect } from 'react';

/**
 * 주소의 #id가 접힌 details이거나 그 안에 있으면 펼치고 그 자리로 옮긴다. 화면에는 아무것도 그리지 않는다.
 * 같은 주소를 다시 누르면 hashchange가 없으므로 그때만 링크 클릭을 듣는다.
 */
export default function OpenHashTarget() {
  useEffect(() => {
    const openFromUrl = () => openTarget(window.location.hash);
    const openFromClick = ({ target, metaKey, ctrlKey, shiftKey, altKey }: MouseEvent) => {
      if (metaKey || ctrlKey || shiftKey || altKey) return;
      const link = target instanceof Element && target.closest('a[href^="#"]');
      if (link instanceof HTMLAnchorElement && link.hash === window.location.hash) openFromUrl();
    };
    openFromUrl();
    window.addEventListener('hashchange', openFromUrl);
    document.addEventListener('click', openFromClick);
    return () => {
      window.removeEventListener('hashchange', openFromUrl);
      document.removeEventListener('click', openFromClick);
    };
  }, []);

  return null;
}

function openTarget(hash: string) {
  const target = document.getElementById(decodeHash(hash));
  if (!target) return;
  let opened = false;
  let details = target.closest('details');
  while (details) {
    opened ||= !details.open;
    details.open = true;
    details = details.parentElement?.closest('details') ?? null;
  }
  // 펼친 것이 없으면 브라우저가 이미 옮겼다. 뒤로 가기로 되찾은 자리도 그대로 둔다.
  if (opened) target.scrollIntoView();
}

/** 잘못 인코딩된 주소는 적힌 그대로 찾는다. */
function decodeHash(hash: string) {
  const id = hash.slice(1);
  try {
    return decodeURIComponent(id);
  } catch {
    return id;
  }
}
