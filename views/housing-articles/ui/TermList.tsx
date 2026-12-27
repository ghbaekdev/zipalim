type Props = { items: { term: string; text: string }[] };

/** 이름과 설명을 줄로 나눈 목록 */
export default function TermList({ items }: Props) {
  return (
    <dl className="divide-hub-canvas mt-2 max-w-[42rem] divide-y">
      {items.map(({ term, text }) => (
        <div key={term} className="py-3">
          <dt className="font-bold">{term}</dt>
          <dd className="mt-0.5 leading-relaxed">{text}</dd>
        </div>
      ))}
    </dl>
  );
}
