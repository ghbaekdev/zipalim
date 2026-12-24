'use client';

import { useEffect } from 'react';

/**
 * 주소의 #id가 접힌 details이거나 그 안에 있으면 펼치고 그 자리로 옮긴다. 화면에는 아무것도 그리지 않는다.
 * 같은 주소를 다시 누르면 hashchange가 없으므로 링크 클릭도 함께 듣는다.
 */
export default function OpenHashTarget() {
  useEffect(() => {
    const openFromUrl = () => openTarget(window.location.hash);
    const openFromClick = ({ target }: MouseEvent) => {
      const link = target instanceof Element && target.closest('a[href^="#"]');
      if (link) openTarget(link.getAttribute('href') ?? '');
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
  let details = target.closest('details');
  while (details) {
    details.open = true;
    details = details.parentElement?.closest('details') ?? null;
  }
  target.scrollIntoView();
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
