import type { ServiceSnapshot } from '../model/types';

/** 누구나 새로 받기를 누를 수 있어, 받은 지 이만큼 지나야 공공 API를 다시 부른다. */
const REFRESH_AFTER_MS = 60 * 60 * 1000;

export function isFreshSnapshot({ fetchedAt }: Pick<ServiceSnapshot, 'fetchedAt'>, now: number) {
  return now - Date.parse(fetchedAt) < REFRESH_AFTER_MS;
}
