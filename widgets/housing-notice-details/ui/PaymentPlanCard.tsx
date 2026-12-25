import type { HousingDocument } from '@/entities/housing-notices/lib/housingDocuments';
import type { HousingBrief, PaymentPlan } from '@/entities/housing-notices/model/housingDetail';

import {
  orderPaymentPlans,
  paymentTimeline,
  resalePoints,
  separateCostText,
} from '../lib/paymentTimeline';
import type { PaymentRow } from '../lib/paymentTimeline';
import HousingSourceLink from './HousingSourceLink';
import PaymentPlanPicker from './PaymentPlanPicker';
import ShareSchedule from './ShareSchedule';

type Props = {
  /** 하나 이상 */
  plans: PaymentPlan[];
  points: HousingBrief['points'];
  documents: HousingDocument[];
};

/** 분양에서 언제 얼마를 내는지. 금액은 공고 표에서 고른 예시 주택 하나의 것이다. */
export default function PaymentPlanCard({ plans, points, documents }: Props) {
  const ordered = orderPaymentPlans(plans);
  const resale = resalePoints(points);
  return (
    <section aria-labelledby="payment-plans-heading">
      <h3 id="payment-plans-heading" className="font-bold">
        언제 얼마를 내나요?
      </h3>
      {ordered.length > 1 ? (
        <PaymentPlanPicker
          options={ordered.map((plan) => ({
            name: plan.name,
            panel: <PlanPanel plan={plan} documents={documents} />,
          }))}
        />
      ) : (
        <PlanPanel plan={ordered[0]} documents={documents} />
      )}
      {resale.length > 0 && (
        <div className="mt-5">
          <h3 className="font-bold">언제 팔 수 있나요?</h3>
          {resale.map(({ text, source }, index) => (
            <div key={index} className="mt-1 leading-relaxed">
              <p>{text}</p>
              <HousingSourceLink source={source} documents={documents} />
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function PlanPanel({ plan, documents }: { plan: PaymentPlan } & Pick<Props, 'documents'>) {
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-x-3">
        <p className="text-[0.9375rem]">예시: {plan.example} 기준, 집마다 달라요</p>
        <HousingSourceLink source={plan.source} documents={documents} />
      </div>
      <p className="text-hub-muted mb-3 text-sm leading-relaxed">{separateCostText(plan)}</p>
      <ul className="bg-hub-canvas divide-hub-line divide-y rounded-2xl px-4 tabular-nums">
        {paymentTimeline(plan).map((row) => (
          <TimelineRow key={row.when} row={row} />
        ))}
      </ul>
      <ShareSchedule plan={plan} />
    </>
  );
}

function TimelineRow({ row: { title, total, lines } }: { row: PaymentRow }) {
  return (
    <li className="py-3.5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <h4 className="font-bold">{title}</h4>
        {total ? (
          <p className="text-[1.0625rem] font-extrabold">{total}</p>
        ) : (
          <p className="text-hub-muted text-sm font-semibold">합계 확인 필요</p>
        )}
      </div>
      <ul className="mt-1.5 space-y-1.5 text-sm leading-relaxed">
        {lines.map(({ label, amount, note }, index) => (
          <li key={index}>
            <p className="flex flex-wrap justify-between gap-x-3">
              <span>{label}</span>
              {/* 한 번만 내는 돈 하나뿐이면 합계가 곧 그 금액이다. */}
              {(lines.length > 1 || amount !== total) && (
                <span className="font-semibold">{amount}</span>
              )}
            </p>
            {note && <p className="text-hub-muted">{note}</p>}
          </li>
        ))}
      </ul>
    </li>
  );
}
