import { policyChange, policyEffectiveLabel } from '@/shared/lib/policyChange';

/** 시행을 앞둔 변경. 지금 적용되는 본문 위에 놓인다. */
export default function PolicyChangeNotice() {
  return (
    <section
      id="policy-change"
      aria-labelledby="policy-change-title"
      className="hub-card mb-3 grid scroll-mt-6 gap-3 p-5 leading-relaxed sm:mb-4 sm:p-8"
    >
      <h2 id="policy-change-title" className="text-lg font-bold tracking-tight text-balance">
        {policyEffectiveLabel()}부터 개인정보처리방침과 이용약관이 바뀌어요
      </h2>
      <ul className="grid list-disc gap-1.5 pl-5">
        {policyChange.changes.map((change) => (
          <li key={change}>{change}</li>
        ))}
      </ul>
      <p className="text-hub-muted text-sm">시행일 전까지는 아래의 지금 내용이 적용돼요.</p>
    </section>
  );
}
