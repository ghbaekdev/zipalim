import { Check, CircleHelp } from 'lucide-react';

import { ApplicationStatus } from '@/entities/housing-notices/model/applicationStatus';

import Badge from '@/shared/ui/Badge';

import SampleFigure from './SampleFigure';

const figures = [
  ['보증금', '5,000만원부터'],
  ['월세', '21만원부터'],
  ['전용면적', '36~59㎡'],
  ['모집', '120호'],
] as const;

const groups = [
  { title: '확인이 필요한 조건', Icon: CircleHelp, items: ['총자산'] },
  { title: '맞는 조건', Icon: Check, items: ['무주택', '혼인', '소득'] },
] as const;

/** 실제 상세처럼 신청 기간과 핵심 숫자 다음에 내 조건 카드를 둔다. */
export default function NoticeDetailSample() {
  return (
    <SampleFigure caption="공고 상세의 예시예요. 실제 공고가 아니에요.">
      <div className="grid items-start gap-3 md:grid-cols-2">
        <div className="grid gap-4 rounded-xl bg-white p-4 tabular-nums sm:p-5">
          <div>
            <p className="text-hub-muted flex items-center gap-2 text-sm">
              <Badge tone="blue">{ApplicationStatus.OPEN}</Badge>
              SH · 매입임대
            </p>
            <p className="mt-2 text-lg leading-snug font-extrabold tracking-tight">
              신혼·신생아 매입임대주택 예비입주자 모집
            </p>
          </div>
          <div className="bg-hub-canvas flex items-center justify-between gap-3 rounded-xl px-4 py-3">
            <div>
              <p className="text-hub-muted text-[0.8125rem]">신청 기간</p>
              <p className="text-[0.9375rem] font-bold">12.15(화) ~ 12.17(목)</p>
            </div>
            <span className="text-hub-blue-ink text-lg font-extrabold">D-2</span>
          </div>
          <dl className="grid grid-cols-2 gap-3">
            {figures.map(([label, value]) => (
              <div key={label}>
                <dt className="text-hub-muted text-[0.8125rem]">{label}</dt>
                <dd className="font-bold">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="overflow-hidden rounded-xl bg-white">
          <div className="bg-primary p-4 text-white sm:px-5">
            <p className="text-sm font-bold">내 조건과 비교</p>
            <p className="mt-1.5 text-lg leading-snug font-extrabold">확인할 조건이 1개 있어요</p>
          </div>
          <div className="grid gap-4 p-4 sm:px-5">
            {groups.map(({ title, Icon, items }) => (
              <div key={title}>
                <p className="flex justify-between gap-3 text-[0.9375rem] font-extrabold">
                  {title}
                  <span className="text-hub-blue-ink text-sm">{items.length}개</span>
                </p>
                <ul className="mt-2 grid gap-2">
                  {items.map((item) => (
                    <li key={item} className="flex items-center gap-2 text-[0.9375rem]">
                      <Icon aria-hidden="true" className="text-hub-blue-ink size-4 shrink-0" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </div>
    </SampleFigure>
  );
}
