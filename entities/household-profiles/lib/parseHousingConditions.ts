import { CurrentHousing, EmploymentStatus, type HousingConditions } from '../model/types.ts';
import { upgradeHousingConditions } from './upgradeHousingConditions.ts';

const money = [
  'assessedHouseholdIncomeKrw',
  'totalAssetsKrw',
  'vehicleValueKrw',
  'subscriptionPayments',
] as const;
const birthYears = ['applicantBirthYear', 'partnerBirthYear'] as const;
const homes = ['applicantHomeOwnership', 'householdHomeOwnership'] as const;
const flags = [
  'dualIncome',
  'hasVehicle',
  'pregnant',
  'lowIncomeEligible',
  'hasHousingSubscription',
  'smeEmployee',
] as const;

function isDateOrMonth(value: unknown): value is string | null {
  if (value === null) return true;
  if (
    typeof value !== 'string' ||
    !/^\d{4}-(0[1-9]|1[0-2])(?:-\d{2})?$/.test(value) ||
    value.startsWith('0000')
  )
    return false;
  const day = value.length === 7 ? value + '-01' : value;
  const date = new Date(day + 'T00:00:00Z');
  return Number.isFinite(date.valueOf()) && date.toISOString().startsWith(day);
}

function isBirthYear(value: unknown) {
  return (
    typeof value === 'number' &&
    Number.isInteger(value) &&
    value >= 1900 &&
    value <= new Date().getFullYear()
  );
}

function validChild(value: unknown) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const child = value as Record<string, unknown>;
  return Object.keys(child).length === 1 && isDateOrMonth(child.bornOn);
}

export function parseHousingConditions(value: unknown): HousingConditions | null | undefined {
  if (value === null) return null;
  if (!value || typeof value !== 'object' || Array.isArray(value)) return undefined;
  const upgraded = upgradeHousingConditions(value as Record<string, unknown>);
  for (const [key, entry] of Object.entries(upgraded)) {
    if ((money as readonly string[]).includes(key)) {
      if (
        entry !== null &&
        (typeof entry !== 'number' || !Number.isSafeInteger(entry) || entry < 0)
      )
        return undefined;
    } else if ((birthYears as readonly string[]).includes(key)) {
      if (entry !== null && !isBirthYear(entry)) return undefined;
    } else if ((flags as readonly string[]).includes(key)) {
      if (entry !== null && typeof entry !== 'boolean') return undefined;
    } else if ((homes as readonly string[]).includes(key)) {
      if (![null, 'owned', 'not_owned', 'unknown'].includes(entry as string | null))
        return undefined;
    } else if (key === 'currentHousing') {
      if (entry !== null && !(Object.values(CurrentHousing) as unknown[]).includes(entry))
        return undefined;
    } else if (key === 'employmentStatus') {
      if (entry !== null && !(Object.values(EmploymentStatus) as unknown[]).includes(entry))
        return undefined;
    } else if (key === 'children') {
      if (
        entry !== null &&
        (!Array.isArray(entry) || entry.length > 30 || !entry.every(validChild))
      )
        return undefined;
    } else return undefined;
  }
  const result = upgraded as HousingConditions;
  if (result.hasVehicle === false && result.vehicleValueKrw != null && result.vehicleValueKrw > 0)
    return undefined;
  if (result.hasHousingSubscription === false && (result.subscriptionPayments ?? 0) > 0)
    return undefined;
  if (
    result.employmentStatus != null &&
    result.employmentStatus !== EmploymentStatus.EMPLOYED &&
    result.smeEmployee != null
  )
    return undefined;
  return result;
}
