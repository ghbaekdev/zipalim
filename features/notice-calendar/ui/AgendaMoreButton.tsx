import Button from '@/shared/ui/Button';

type Props = { count: number; onClick: () => void };

/** 접어 둔 공고를 모두 편다. 남은 것이 없으면 그리지 않는다. */
export default function AgendaMoreButton({ count, onClick }: Props) {
  if (count <= 0) return null;
  return (
    <Button
      type="button"
      onClick={onClick}
      className="hub-card hover:bg-hub-card-hover text-hub-muted min-h-12 w-full cursor-pointer text-[0.9375rem] font-semibold tabular-nums"
    >
      {count}건 더 보기
    </Button>
  );
}
