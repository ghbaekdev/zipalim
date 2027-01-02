import Link from 'next/link';

import { policyEffectiveLabel } from '@/shared/lib/policyChange';

type Props = { className: string };

/** 시행을 앞둔 방침 변경으로 가는 한 줄. 홈과 푸터에 둔다. */
export default function PolicyChangeLink({ className }: Props) {
  return (
    <Link href="/privacy#policy-change" prefetch={false} className={className}>
      {policyEffectiveLabel()}부터 개인정보처리방침이 바뀌어요
    </Link>
  );
}
