/** 다른 카드에서 고른 집을 전환 계산기에서 열어 달라는 요청 */
export const RENT_UNIT_REQUEST_EVENT = 'zipalim:rent-unit-request';

export type RentUnitRequest = { placeName: string; depositKrw: number; monthlyRentKrw: number };

export function requestRentUnit(request: RentUnitRequest) {
  window.dispatchEvent(new CustomEvent(RENT_UNIT_REQUEST_EVENT, { detail: request }));
}
