import Link from 'next/link';
import type { ComponentProps } from 'react';

import { cn } from '@/shared/lib/cn';
import Button from '@/shared/ui/Button';

import type { NoticeLink } from '../lib/noticeLinks';

type Props = Pick<ComponentProps<typeof Button>, 'variant' | 'className'> & { link: NoticeLink };

/** 공고 상세의 큰 버튼. 머리 옆과 좁은 화면의 하단 막대가 함께 쓴다. */
export default function NoticeLinkButton({
  link: { href, label, external },
  variant = 'primary',
  className,
}: Props) {
  return (
    <Button
      asChild
      variant={variant}
      className={cn(
        'flex min-h-13 flex-1 items-center justify-center rounded-[0.875rem] px-4 text-center font-bold',
        className,
      )}
    >
      {external ? (
        <a href={href} target="_blank" rel="noreferrer">
          {label}
        </a>
      ) : (
        <Link href={href}>{label}</Link>
      )}
    </Button>
  );
}
