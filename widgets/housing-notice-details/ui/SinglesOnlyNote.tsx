import { CircleAlert } from 'lucide-react';

/** 조건을 모르는 사람에게 미혼만 신청하는 공고임을 알리는 한 줄 */
export default function SinglesOnlyNote() {
  return (
    <p className="hub-card flex min-h-13 items-center gap-2.5 px-5 py-3 font-bold sm:px-8">
      <CircleAlert aria-hidden="true" className="text-hub-blue-ink size-5 shrink-0" />
      미혼만 신청할 수 있어요
    </p>
  );
}
