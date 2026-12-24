/* 다시 켤 때 맨 위에 'use client'를 되돌린다. */
import type { AdPlacement } from '@/shared/lib/adPlacements';

type Props = {
  placement: AdPlacement;
  /** 보여줄 화면 폭과 위치. display: none이면 광고를 요청하지 않는다. */
  className?: string;
};

/** 구글 광고를 잠시 꺼 둔다. 아무것도 그리지 않는다. 스크립트는 app/layout.tsx에서 이미 불러오므로, 다시 켤 때 아래 주석만 푼다. */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export default function AdSlot(_props: Props) {
  return null;
}

// import { useEffect, useRef } from 'react';
//
// import { AD_CLIENT, AD_HOST } from '@/shared/lib/adPlacements';
// import type { AdPlacement } from '@/shared/lib/adPlacements';
// import { cn } from '@/shared/lib/cn';
//
//
// type AdWindow = Window & { adsbygoogle?: unknown[] };
//
// /** AdSense 광고 한 칸. 화면에 가까워질 때 한 번만 요청하고, 채울 광고가 없으면 칸을 접는다. */
// export default function AdSlot({ placement, className }: Props) {
//   const frameRef = useRef<HTMLDivElement>(null);
//   const { slot, size } = placement;
//
//   useEffect(() => {
//     const frame = frameRef.current;
//     // 뒤로 가기로 되살아난 화면에는 이미 받은 광고가 남아 있다.
//     if (!frame || frame.hasChildNodes() || window.location.hostname !== AD_HOST) return;
//
//     const observer = new IntersectionObserver(
//       (entries) => {
//         if (!entries.some(({ isIntersecting }) => isIntersecting)) return;
//         observer.disconnect();
//         // push는 문서에서 아직 비어 있는 첫 ins를 채우므로, ins는 요청하는 순간에만 만든다.
//         const ad = document.createElement('ins');
//         ad.className = cn('adsbygoogle block', size);
//         ad.dataset.adClient = AD_CLIENT;
//         ad.dataset.adSlot = slot;
//         frame.append(ad);
//         const adWindow = window as AdWindow;
//         (adWindow.adsbygoogle ??= []).push({});
//       },
//       { rootMargin: '300px 0px' },
//     );
//     observer.observe(frame);
//     return () => observer.disconnect();
//   }, [slot, size]);
//
//   return (
//     <aside
//       aria-label="광고"
//       className={cn('has-[ins[data-ad-status=unfilled]]:hidden! max-[359px]:hidden', className)}
//     >
//       <div className="mx-auto w-fit max-w-full overflow-clip">
//         <p aria-hidden="true" className="text-hub-muted pb-1 text-xs">
//           광고
//         </p>
//         <div ref={frameRef} className={cn('bg-hub-soft', size)} />
//       </div>
//     </aside>
//   );
// }
