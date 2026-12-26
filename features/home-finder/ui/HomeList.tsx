import { splitStationName } from '@/features/housing-map/lib/stationLabel';
import StationLine from '@/features/housing-map/ui/StationLine';

import { contractDeposit } from '@/entities/housing-notices/lib/contractDeposit';
import { amountText, unitAmounts } from '@/entities/housing-notices/lib/figureText';
import { formatKrw } from '@/entities/housing-notices/lib/formatHousingFacts';
import type { HousingBrief } from '@/entities/housing-notices/model/housingDetail';

import type { FinderHome } from '../model/homeFinder';
import { PriceBasis } from '../model/homeFinder';

type Props = {
  homes: FinderHome[];
  /** 고르지 않아 목록에서 뺀 구간까지, 집에 적힌 모든 구간 */
  allTiers: (home: FinderHome) => FinderHome['tiers'];
  basis: PriceBasis;
  /** 보증금에서 계약금이 차지하는 비율. 모르면 null */
  contractPercent: HousingBrief['contractDepositPercent'];
  /** 집마다 적을 유형 이름. 적지 않으면 null */
  supplyLabel: (type: string) => string | null;
  /** 이 집을 전환 계산기에서 연다. 계산기가 없으면 비운다. */
  onConvert?: (home: FinderHome) => void;
};

const UNKNOWN_PRICE = '금액은 공고문 확인';

export default function HomeList({
  homes,
  allTiers,
  basis,
  contractPercent,
  supplyLabel,
  onConvert,
}: Props) {
  return (
    <ul className="grid gap-x-8 lg:grid-cols-2">
      {homes.map((home) => {
        const sideTexts = sideTextsOf(home, basis, contractPercent);
        const tiers = allTiers(home);
        const supplies = suppliesText(home, supplyLabel);
        return (
          <li
            key={home.key}
            className="border-hub-canvas grid content-start gap-1 border-b py-3.5 text-sm"
          >
            <div className="flex items-baseline justify-between gap-3">
              <p className="min-w-0 text-base leading-snug font-semibold">{home.name}</p>
              <p className="shrink-0 text-[1.0625rem] font-bold tabular-nums">
                {priceText(home, basis)}
              </p>
            </div>
            <div className="text-hub-muted flex items-baseline justify-between gap-3 tabular-nums">
              <p>
                {[
                  home.region,
                  home.exclusiveAreaM2 === null
                    ? '면적은 공고문 확인'
                    : `전용 ${home.exclusiveAreaM2}㎡`,
                  unitsText(home, supplyLabel),
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
              {sideTexts.length > 0 && (
                <div className="shrink-0 text-right">
                  {sideTexts.map((text) => (
                    <p key={text}>{text}</p>
                  ))}
                </div>
              )}
            </div>
            {tiers.length > 0 && (
              // 한 구간만 골라도 다른 구간의 금액은 첫 HTML에 남긴다.
              <ul
                hidden={!home.tiers.length}
                className="bg-hub-canvas my-1 grid gap-1 rounded-xl px-3 py-2.5 tabular-nums"
              >
                {tiers.map((tier) => (
                  <li
                    key={tier.supplyType}
                    className="flex flex-wrap items-baseline justify-between gap-x-3"
                  >
                    <span className="text-hub-muted">{tier.supplyType}</span>
                    <span className="font-semibold">{tierText(tier, basis)}</span>
                  </li>
                ))}
              </ul>
            )}
            {home.station && (
              <StationLine
                compact
                station={{
                  ...splitStationName(home.station.name),
                  distanceM: home.station.distanceM,
                }}
              />
            )}
            {supplies && (
              <p className="text-hub-muted text-[0.8125rem] leading-relaxed">{supplies}</p>
            )}
            {onConvert && Boolean(home.depositKrw && home.monthlyRentKrw) && (
              <button
                type="button"
                onClick={() => onConvert(home)}
                className="text-hub-accent focus-visible:outline-ring min-h-11 w-fit cursor-pointer font-semibold hover:underline focus-visible:outline-2"
              >
                보증금 바꿔보기<span className="sr-only">, {home.name}</span>
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}

function priceText(home: FinderHome, basis: PriceBasis) {
  const isDeposit = basis === PriceBasis.DEPOSIT;
  const text = amountText(unitAmounts(home, isDeposit ? 'depositKrw' : 'monthlyRentKrw'));
  if (text === null) return UNKNOWN_PRICE;
  return isDeposit ? text : `월 ${text}`;
}

/** 큰 글자로 적지 않은 쪽의 금액. 구간마다 다른 집은 아래에 모두 적으므로 뺀다. */
function extraText({ tiers, depositKrw, monthlyRentKrw }: FinderHome, basis: PriceBasis) {
  if (tiers.length) return null;
  if (basis === PriceBasis.DEPOSIT)
    return monthlyRentKrw ? `월 ${formatKrw(monthlyRentKrw)}` : null;
  return depositKrw === null ? null : `보증금 ${formatKrw(depositKrw)}`;
}

/** 금액 아래에 적는 줄. 계약금은 보증금 바로 아래에 온다. 구간마다 보증금이 다른 집은 계약금을 뺀다. */
function sideTextsOf(
  home: FinderHome,
  basis: PriceBasis,
  contractPercent: Props['contractPercent'],
) {
  const extra = extraText(home, basis);
  const contract = home.tiers.length ? null : contractDeposit(home.depositKrw, contractPercent);
  const texts = basis === PriceBasis.DEPOSIT ? [contract, extra] : [extra, contract];
  return texts.filter((text) => text !== null);
}

function tierText({ depositKrw, monthlyRentKrw }: FinderHome['tiers'][number], basis: PriceBasis) {
  const deposit = basis === PriceBasis.DEPOSIT ? '전세금' : '보증금';
  const amounts = [
    depositKrw !== null && `${deposit} ${formatKrw(depositKrw)}`,
    monthlyRentKrw !== null &&
      (monthlyRentKrw > 0 || basis === PriceBasis.RENT) &&
      `월 ${formatKrw(monthlyRentKrw)}`,
  ].filter(Boolean);
  return amounts.length ? amounts.join(' · ') : UNKNOWN_PRICE;
}

/** 구간으로 합친 집의 유형 이름은 금액과 함께 적는다. */
const namesSupplies = ({ tiers, supplies }: FinderHome, supplyLabel: Props['supplyLabel']) =>
  !tiers.length && supplies.some(({ type }) => supplyLabel(type) !== null);

/** 유형 이름을 적지 않는 집의 호수. 모르면 null */
function unitsText(home: FinderHome, supplyLabel: Props['supplyLabel']) {
  const [{ count }] = home.supplies;
  return namesSupplies(home, supplyLabel) || count === null ? null : `${count}호`;
}

function suppliesText(home: FinderHome, supplyLabel: Props['supplyLabel']) {
  if (!namesSupplies(home, supplyLabel)) return null;
  return home.supplies
    .map(({ type, count }) => {
      const name = supplyLabel(type) ?? type;
      return count === null ? `${name} · 호수는 공고문 확인` : `${name} ${count}호`;
    })
    .join(', ');
}
