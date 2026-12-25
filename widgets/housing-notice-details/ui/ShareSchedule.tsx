import type { PaymentPlan } from '@/entities/housing-notices/model/housingDetail';

import { shareSchedule } from '../lib/paymentTimeline';

/** 입주한 뒤 나눠 사는 지분. 막대는 집 전체에서 이번에 사는 몫이고, 뜻은 글자가 전한다. */
export default function ShareSchedule({ plan }: { plan: PaymentPlan }) {
  const shares = shareSchedule(plan);
  if (!shares.length) return null;
  return (
    <div className="mt-5">
      <h4 className="font-bold">
        {shares.every(({ label }) => label.includes('지분'))
          ? '나머지 지분은 나눠 사요'
          : '나중에 내요'}
      </h4>
      <ul className="mt-2 space-y-3 text-[0.9375rem] tabular-nums">
        {shares.map(({ label, percent, amount, note }, index) => (
          <li key={index}>
            <p className="flex flex-wrap justify-between gap-x-3">
              <span>{label}</span>
              <strong>{amount}</strong>
            </p>
            {percent !== null && (
              <span aria-hidden="true" className="bg-hub-canvas mt-1 block h-2 rounded-full">
                <span
                  className="bg-hub-control block h-full rounded-full"
                  style={{ width: `${percent}%` }}
                />
              </span>
            )}
            {note && <p className="text-hub-muted mt-1 text-sm leading-relaxed">{note}</p>}
          </li>
        ))}
      </ul>
    </div>
  );
}
