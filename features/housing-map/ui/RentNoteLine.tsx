import Link from 'next/link';

import { RENT_CONVERSION_SECTION } from '@/features/rent-conversions/model/rentConversion';

import type { MapNotice } from '../model/types';

type Props = { notice: Pick<MapNotice, 'href' | 'rentNote'> };

/** 보증금을 바꿀 수 있는 공고에서, 적힌 금액이 어떤 조건의 것인지 알리는 줄 */
export default function RentNoteLine({ notice: { href, rentNote } }: Props) {
  if (!rentNote) return null;
  return (
    <p className="text-hub-muted text-[0.8125rem] leading-relaxed break-keep">
      {rentNote.text}
      {rentNote.calculator && (
        <>
          {' '}
          <Link
            href={`${href}#${RENT_CONVERSION_SECTION.id}`}
            prefetch={false}
            className="text-hub-blue-ink inline-block py-1 font-semibold underline underline-offset-3"
          >
            상세에서 계산해 보기
          </Link>
        </>
      )}
    </p>
  );
}
