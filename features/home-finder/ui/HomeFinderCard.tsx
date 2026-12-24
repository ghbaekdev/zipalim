'use client';

import DetailCard from '@/shared/ui/DetailCard';

import { groupSize, moveInOf } from '../lib/supplyGroups';
import type { FinderHome, FinderPlan, HomePreference, PriceBasis } from '../model/homeFinder';
import { FinderMode, HOME_FINDER_SECTION, MOVE_IN_LABELS } from '../model/homeFinder';
import { useHomeFinder } from '../model/useHomeFinder';
import HomeFilterFields from './HomeFilterFields';
import HomeResults from './HomeResults';
import SupplyPicker from './SupplyPicker';

type Props = {
  /** 기준 금액을 아는 집이 하나 이상 있다. */
  plan: FinderPlan;
  basis: PriceBasis;
  /** 내 조건으로 정한 유형 묶음. 정하지 못하면 null */
  mineId: string | null;
  preference: HomePreference;
  /** 고른 집을 전환 계산기에서 연다. 계산기가 없는 공고면 비운다. */
  onConvert?: (home: FinderHome) => void;
};

export default function HomeFinderCard({ plan, basis, mineId, preference, onConvert }: Props) {
  const finder = useHomeFinder({ plan, basis, mineId, preference });
  const { group, asksMoveIn } = finder;
  const { mode, homes, groups, excluded } = plan;
  const { id } = HOME_FINDER_SECTION;

  if (mode === FinderMode.SUPPLY && !group)
    return (
      <DetailCard id={id} title="어떤 유형으로 신청하나요?">
        <Description>유형마다 고를 수 있는 집과 금액이 달라요.</Description>
        <SupplyPicker groups={groups} basis={basis} onSelect={finder.selectGroup} />
        <ExcludedNote excluded={excluded} />
      </DetailCard>
    );

  const isMine = group !== null && group.id === mineId;
  const supplyLabel = (type: string) => {
    if (group?.types.length === 1) return null;
    const moveIn = asksMoveIn && moveInOf(type);
    return moveIn ? MOVE_IN_LABELS[moveIn] : type;
  };
  return (
    <DetailCard id={id} title={isMine ? '내가 고를 수 있는 집' : HOME_FINDER_SECTION.title}>
      <Description>
        {isMine && `내 조건에 맞춰 ${group.label} 집을 먼저 골랐어요.`}
        {group && !isMine && '유형마다 고를 수 있는 집과 금액이 달라요.'}
        {mode === FinderMode.NEWLYWED && '모두 신혼부부용이에요. 예산부터 골라보세요.'}
        {mode === FinderMode.PLAIN &&
          `이 공고의 집 ${homes.length.toLocaleString('ko-KR')}개 중에서 골라 드려요.`}
      </Description>
      {group && (
        <div className="mt-4">
          <div className="flex flex-wrap items-center justify-between gap-x-3">
            <h3 className="text-[1.0625rem] font-bold">
              {group.label} 집 <span className="text-hub-blue-ink">{groupSize(group)}</span>
            </h3>
            <button
              type="button"
              onClick={finder.leaveGroup}
              className="text-hub-blue-ink focus-visible:outline-ring min-h-11 cursor-pointer text-[0.9375rem] font-bold hover:underline focus-visible:outline-2"
            >
              다른 유형도 보기
            </button>
          </div>
          {group.note && <p className="text-hub-muted text-sm leading-relaxed">{group.note}</p>}
        </div>
      )}
      <HomeFilterFields key={group?.id} finder={finder} basis={basis} />
      <HomeResults finder={finder} basis={basis} supplyLabel={supplyLabel} onConvert={onConvert} />
      <ExcludedNote excluded={excluded} />
      <p className="text-hub-muted mt-3 text-[0.8125rem] leading-relaxed">
        {asksMoveIn &&
          '신규 입주는 새로 공급하는 집, 예비입주자는 빈집이 나면 순번대로 들어가는 집이에요. '}
        단지·면적·금액이 같은 집은 하나로 합쳤어요. 공급 유형마다 신청 자격이 달라요. 최종 내용은
        공고문에서 확인해 주세요.
      </p>
    </DetailCard>
  );
}

function Description({ children }: { children: React.ReactNode }) {
  return <p className="text-hub-muted mt-1 text-[0.9375rem]">{children}</p>;
}

function ExcludedNote({ excluded }: Pick<FinderPlan, 'excluded'>) {
  if (!excluded) return null;
  const { units } = excluded;
  return (
    <p className="text-hub-muted mt-3 text-[0.8125rem] leading-relaxed">
      {units === null
        ? '주거약자용 집은 뺐어요'
        : `주거약자용 ${units.toLocaleString('ko-KR')}호는 뺐어요`}
    </p>
  );
}
