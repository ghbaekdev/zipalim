'use client';

import type { MyPriceTier } from '@/entities/housing-notices/lib/myPriceTier';
import type { HousingBrief, PriceTier } from '@/entities/housing-notices/model/housingDetail';

import DetailCard from '@/shared/ui/DetailCard';

import { groupSize, isAccessible, moveInOf } from '../lib/supplyGroups';
import type { FinderHome, FinderPlan, HomePreference, PriceBasis } from '../model/homeFinder';
import { FinderMode, HOME_FINDER_SECTION, MOVE_IN_LABELS } from '../model/homeFinder';
import type { HomeFinder } from '../model/useHomeFinder';
import { useHomeFinder } from '../model/useHomeFinder';
import HomeFilterFields from './HomeFilterFields';
import HomeResults from './HomeResults';
import SupplyPicker from './SupplyPicker';
import TierSwitch from './TierSwitch';

type Props = {
  /** 기준 금액을 아는 집이 하나 이상 있다. */
  plan: FinderPlan;
  basis: PriceBasis;
  /** 내 조건으로 정한 유형 묶음. 정하지 못하면 null */
  mineId: string | null;
  preference: HomePreference;
  /** 같은 집의 금액을 가르는 구간. 구간을 고르지 않는 공고면 비어 있다. */
  tiers: PriceTier[];
  /** 우리 집의 구간. 정하지 못하면 null */
  mineTier: MyPriceTier | null;
  /** 보증금에서 계약금이 차지하는 비율. 모르면 null */
  contractPercent: HousingBrief['contractDepositPercent'];
  /** 목록의 금액이 어느 조건의 것인지. 조건이 하나면 비운다. */
  amountNote?: string;
  /** 고른 집을 전환 계산기에서 연다. 계산기가 없는 공고면 비운다. */
  onConvert?: (home: FinderHome) => void;
};

export default function HomeFinderCard({
  plan,
  basis,
  mineId,
  preference,
  tiers,
  mineTier,
  contractPercent,
  amountNote,
  onConvert,
}: Props) {
  const finder = useHomeFinder({
    plan,
    basis,
    mineId,
    preference,
    hasTiers: tiers.length > 0,
    mineTier,
  });
  const { group, groups, asksMoveIn } = finder;
  const { mode, excluded } = plan;
  const { id } = HOME_FINDER_SECTION;

  if (mode === FinderMode.SUPPLY && !group)
    return (
      <DetailCard id={id} title="어떤 유형으로 신청하나요?">
        <Description>유형마다 고를 수 있는 집과 금액이 달라요.</Description>
        <SupplyPicker groups={groups} basis={basis} onSelect={finder.selectGroup} />
        <ExcludedNote excluded={excluded} finder={finder} />
      </DetailCard>
    );

  const isMine = group !== null && group.id === mineId;
  const supplyLabel = (type: string) => {
    if (group?.types.length === 1 && !isAccessible(type)) return null;
    const moveIn = asksMoveIn && moveInOf(type);
    if (!moveIn) return type;
    return isAccessible(type) ? `${MOVE_IN_LABELS[moveIn]} · 주거약자용` : MOVE_IN_LABELS[moveIn];
  };
  // 유형 이름을 적지 않는 목록은 집마다 호수를 모른다고 적지 않으므로 여기에서 알린다.
  const hasUnknownUnits = group?.units === null && group.types.length === 1;
  const groupNote = [group?.note, hasUnknownUnits && '호수는 공고문에서 확인하세요.']
    .filter(Boolean)
    .join(' ');
  return (
    <DetailCard id={id} title={isMine ? '내가 고를 수 있는 집' : HOME_FINDER_SECTION.title}>
      <Description>
        {isMine && `내 조건에 맞춰 ${group.label} 집을 먼저 골랐어요.`}
        {group && !isMine && '유형마다 고를 수 있는 집과 금액이 달라요.'}
        {mode === FinderMode.NEWLYWED && '모두 신혼부부용이에요. 예산부터 골라보세요.'}
        {mode === FinderMode.PLAIN &&
          `이 공고의 집 ${finder.homeCount.toLocaleString('ko-KR')}개 중에서 골라 드려요.`}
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
          {groupNote && <p className="text-hub-muted text-sm leading-relaxed">{groupNote}</p>}
        </div>
      )}
      {amountNote && <p className="text-hub-muted mt-3 text-[0.9375rem]">{amountNote}</p>}
      {tiers.length > 0 && (
        <div className="mt-4">
          <TierSwitch
            tiers={tiers}
            mine={mineTier}
            value={finder.tier}
            onChange={finder.changeTier}
          />
        </div>
      )}
      <HomeFilterFields key={group?.id} finder={finder} basis={basis} />
      <HomeResults
        finder={finder}
        basis={basis}
        contractPercent={contractPercent}
        supplyLabel={supplyLabel}
        onConvert={onConvert}
      />
      <ExcludedNote excluded={excluded} finder={finder} />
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

type ExcludedNoteProps = Pick<FinderPlan, 'excluded'> & { finder: HomeFinder };

/** 주거약자용 집을 뺐는지와, 다시 넣거나 빼는 버튼 */
function ExcludedNote({ excluded, finder }: ExcludedNoteProps) {
  if (!excluded) return null;
  const { units } = excluded;
  const count = units === null ? null : `${units.toLocaleString('ko-KR')}호`;
  return (
    <div className="mt-3 flex flex-wrap items-center gap-x-3 text-sm">
      <p aria-live="polite" className="text-hub-muted">
        {finder.includesExcluded
          ? `주거약자용 ${count ?? '집'}도 함께 보여줘요`
          : `주거약자용 ${count ? `${count}는` : '집은'} 뺐어요`}
      </p>
      <button
        type="button"
        onClick={finder.toggleExcluded}
        className="text-hub-blue-ink focus-visible:outline-ring min-h-11 cursor-pointer font-bold hover:underline focus-visible:outline-2"
      >
        {finder.includesExcluded ? '주거약자용 집 빼기' : '주거약자용 집도 보기'}
      </button>
    </div>
  );
}
