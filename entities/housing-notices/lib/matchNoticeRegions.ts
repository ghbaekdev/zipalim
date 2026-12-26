import regions from '../../../data/regions.json' with { type: 'json' };
import { currentSido } from './currentSido.ts';

export function matchNoticeRegions(desiredRegions: string[], noticeRegions: string[]) {
  const matched = [];
  const approximate = [];
  for (const region of noticeRegions) {
    const [written, ...parts] = region.trim().split(/[\s|]+/);
    const prefix = currentSido(written);
    const province = Object.keys(regions).find(
      (name) => name === prefix || (prefix.length >= 2 && name.startsWith(prefix)),
    );
    const districts = province ? regions[province as keyof typeof regions] : [];
    const area = parts.join('');
    const district = area && districts.find((name) => area.startsWith(name));
    if (
      province &&
      (desiredRegions.includes(province) ||
        (district && desiredRegions.includes(`${province}|${district}`)))
    ) {
      matched.push(region);
    } else if (
      !province ||
      (!district && desiredRegions.some((value) => value.startsWith(`${province}|`)))
    ) {
      approximate.push(region);
    }
  }
  return { matched, approximate };
}
