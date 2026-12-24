'use client';

import { useEffect, useRef } from 'react';

import { NOTICE_BODY_ID } from '../model/noticeBody';

/** 이미 그려진 공고 내용을 접는다. 주소가 공고 내용의 한 자리를 가리키면 그대로 둔다. */
export default function CloseNoticeBody() {
  const done = useRef(false);

  useEffect(() => {
    // 뒤로 가기로 되살아난 화면에서는 사용자가 펼쳐 둔 것을 다시 접지 않는다.
    if (done.current) return;
    done.current = true;
    if (/^#(detail|question)-/.test(window.location.hash)) return;
    const body = document.getElementById(NOTICE_BODY_ID);
    if (body instanceof HTMLDetailsElement) body.open = false;
  }, []);

  return null;
}
