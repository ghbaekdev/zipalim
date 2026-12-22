import type { RentPlace } from '../model/rentConversion';
import type { RentUnitRequest } from '../model/rentUnitRequest';

/** 단지 이름과 금액이 모두 같은 첫 주택형. 금액이 같으면 계산 결과도 같다. */
export function findRentUnit(
  places: RentPlace[],
  { placeName, depositKrw, monthlyRentKrw }: RentUnitRequest,
): { placeName: string; unitKey: string } | null {
  const unit = places
    .find(({ name }) => name === placeName)
    ?.units.find(
      (option) => option.depositKrw === depositKrw && option.monthlyRentKrw === monthlyRentKrw,
    );
  return unit ? { placeName, unitKey: unit.key } : null;
}
