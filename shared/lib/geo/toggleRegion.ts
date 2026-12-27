/**
 * 지역 목록에서 한 값을 켜고 끈다. 값은 '시도' 또는 '시도|시군구'다.
 * 시·도 전체를 켜면 그 시·도의 시·군·구는 뺀다. 시·군·구를 켜면 그 시·도 전체를 뺀다.
 */
export function toggleRegion(regions: string[], value: string): string[] {
  if (regions.includes(value)) return regions.filter((region) => region !== value);
  const [province, district] = value.split('|');
  const rest = district
    ? regions.filter((region) => region !== province)
    : regions.filter((region) => !region.startsWith(`${province}|`));
  return [...rest, value];
}
