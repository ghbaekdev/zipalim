'use client';

import { useEffect, useRef } from 'react';

import { brand } from '@/shared/lib/brand';

type Props = { message: string };

/** 전송 실패 안내. 보내는 동안 버튼이 비활성이 되며 잃은 초점을 받아 내용을 읽어 준다. */
export default function InquiryError({ message }: Props) {
  const notice = useRef<HTMLParagraphElement>(null);

  useEffect(() => notice.current?.focus(), []);

  return (
    <p
      ref={notice}
      tabIndex={-1}
      className="bg-hub-danger-surface text-hub-danger rounded-xl p-3 text-sm leading-relaxed outline-none"
    >
      {message} 급한 문의는{' '}
      <a href={`mailto:${brand.contactEmail}`} className="underline underline-offset-4">
        {brand.contactEmail}
      </a>
      으로 보내 주세요.
    </p>
  );
}
