import { cn } from '@/shared/lib/cn';

type Props = { title: string; text: string; className?: string };

/** 끝났거나 끝났을 가능성이 큰 공고에서 신청 기간 자리에 두는 안내 */
export default function ClosedNoticeCard({ title, text, className }: Props) {
  return (
    <div className={cn('bg-hub-canvas rounded-2xl px-4 py-3.5 tabular-nums', className)}>
      <p className="font-bold">{title}</p>
      <p className="text-hub-muted mt-0.5 text-sm leading-relaxed">{text}</p>
    </div>
  );
}
