import { visibleArticles } from '../../../entities/housing-articles/lib/listArticles.ts';
import {
  HousingKindGroup,
  housingKindGroup,
} from '../../../entities/housing-notices/lib/housingKindGroup.ts';
import type { MyhomeCatalogItem } from '../../../entities/housing-notices/model/myhomeCatalog';

/** 유형마다 권하는 글. 그 유형을 다룬 글이 먼저 나온다. */
const articleSlugs: Record<HousingKindGroup, string[]> = {
  [HousingKindGroup.HAPPY]: ['happy-housing', 'income-limits', 'waiting-list'],
  [HousingKindGroup.PURCHASED]: ['purchased-rental', 'assets-and-cars', 'residence-period'],
  [HousingKindGroup.PUBLIC_RENTAL]: ['public-rental', 'assets-and-cars', 'waiting-list'],
  [HousingKindGroup.LONG_TERM]: ['long-term-jeonse', 'income-limits', 'residence-period'],
  [HousingKindGroup.YOUTH_SAFE]: ['youth-safe-housing', 'homeless-household', 'deposit-and-rent'],
  [HousingKindGroup.PUBLIC_SALE]: ['public-sale', 'special-supply', 'documents-and-mistakes'],
  [HousingKindGroup.PRIVATE_SALE]: ['private-sale', 'special-supply', 'documents-and-mistakes'],
  [HousingKindGroup.OTHER]: ['homeless-household', 'income-limits', 'documents-and-mistakes'],
};

/** 공고를 읽는 데 도움이 되는 해설 글 */
export function noticeArticles(notice: Pick<MyhomeCatalogItem, 'kind' | 'supplyType' | 'title'>) {
  const group = housingKindGroup(notice);
  // 사회주택·도시형생활주택도 같은 묶음이지만 매입임대 글의 내용과는 다르다.
  const slugs =
    group === HousingKindGroup.PURCHASED && !notice.supplyType.includes('매입임대')
      ? articleSlugs[HousingKindGroup.OTHER]
      : articleSlugs[group];
  const articles = visibleArticles(false);
  return slugs.flatMap((slug) => articles.find((article) => article.slug === slug) ?? []);
}
