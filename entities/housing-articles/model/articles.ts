export const ArticleGroup = {
  QUESTION: '궁금한 것부터',
  KIND: '주택 유형부터',
} as const;
export type ArticleGroup = (typeof ArticleGroup)[keyof typeof ArticleGroup];

export type HousingArticle = {
  slug: string;
  title: string;
  /** 목록과 검색 결과에 쓰는 한 문장 */
  summary: string;
  /** 글 위에 적는 공고 상세의 질문이나 주택 유형 */
  topic: string;
  group: ArticleGroup;
  /** 게시한 날(YYYY-MM-DD). 검토를 마치기 전에는 null이고 어디에도 나오지 않는다. */
  publishedOn: string | null;
  /** 금액과 기준을 공고문으로 확인한 날 */
  checkedOn: string | null;
};

const draft = { publishedOn: null, checkedOn: null };

/** 목록에 나오는 순서 */
export const housingArticles: HousingArticle[] = [
  {
    ...draft,
    slug: 'income-limits',
    title: '신혼부부 소득 기준, 맞벌이면 얼마까지 될까',
    summary: '부부 소득을 더하는 법과 유형별 한도',
    topic: '누가 신청할 수 있나요',
    group: ArticleGroup.QUESTION,
    publishedOn: '2026-12-27',
    checkedOn: '2026-12-27',
  },
  {
    ...draft,
    slug: 'homeless-household',
    title: '나만 무주택이면 될까, 세대 전체가 무주택이어야 할까',
    summary: '청년과 신혼부부가 다른 까닭, 부모님과 사는 경우',
    topic: '누가 신청할 수 있나요',
    group: ArticleGroup.QUESTION,
    publishedOn: '2026-12-27',
    checkedOn: '2026-12-27',
  },
  {
    ...draft,
    slug: 'special-supply',
    title: '신혼부부·생애최초 특별공급, 무엇으로 신청할까',
    summary: '유형별 자격과 뽑는 순서',
    topic: '누가 신청할 수 있나요',
    group: ArticleGroup.QUESTION,
    publishedOn: '2026-12-27',
    checkedOn: '2026-12-27',
  },
  {
    ...draft,
    slug: 'assets-and-cars',
    title: '차가 있어도 공공임대에 신청할 수 있을까',
    summary: '자산과 자동차 기준 보는 법',
    topic: '누가 신청할 수 있나요',
    group: ArticleGroup.QUESTION,
    publishedOn: '2026-12-27',
    checkedOn: '2026-12-27',
  },
  {
    ...draft,
    slug: 'deposit-and-rent',
    title: '보증금을 올리면 월세가 얼마나 줄까',
    summary: '전환 이율과 한도로 계산하기',
    topic: '어떤 집이고, 얼마인가요',
    group: ArticleGroup.QUESTION,
    publishedOn: '2026-12-27',
    checkedOn: '2026-12-27',
  },
  {
    ...draft,
    slug: 'waiting-list',
    title: '예비입주자로 뽑히면 언제 입주할까',
    summary: '순번이 뜻하는 것과 기다리는 동안 할 일',
    topic: '당첨되면 어떻게 되나요',
    group: ArticleGroup.QUESTION,
    publishedOn: '2026-12-27',
    checkedOn: '2026-12-27',
  },
  {
    ...draft,
    slug: 'residence-period',
    title: '공공임대에는 몇 년까지 살 수 있을까',
    summary: '유형별 거주 기간과 재계약',
    topic: '당첨되면 어떻게 되나요',
    group: ArticleGroup.QUESTION,
    publishedOn: '2026-12-27',
    checkedOn: '2026-12-27',
  },
  {
    ...draft,
    slug: 'documents-and-mistakes',
    title: '청약 서류, 무엇을 준비하고 무엇을 조심할까',
    summary: '서류 목록과 공고문의 주의 사항',
    topic: '어떻게 신청하나요',
    group: ArticleGroup.QUESTION,
    publishedOn: '2026-12-27',
    checkedOn: '2026-12-27',
  },
  {
    ...draft,
    slug: 'happy-housing',
    title: '행복주택은 누가, 얼마에, 얼마나 살 수 있을까',
    summary: '행복주택의 자격, 임대료, 거주 기간',
    topic: '행복주택',
    group: ArticleGroup.KIND,
    publishedOn: '2026-12-27',
    checkedOn: '2026-12-27',
  },
  {
    ...draft,
    slug: 'purchased-rental',
    title: '신혼·신생아 매입임대 Ⅰ과 Ⅱ, 무엇이 다를까',
    summary: '월세형과 전세형 매입임대의 차이',
    topic: '매입임대',
    group: ArticleGroup.KIND,
    publishedOn: '2026-12-27',
    checkedOn: '2026-12-27',
  },
  {
    ...draft,
    slug: 'long-term-jeonse',
    title: '장기전세와 미리내집, 무엇이 다를까',
    summary: '이름이 비슷한 서울 전세형 주택 비교',
    topic: '장기전세',
    group: ArticleGroup.KIND,
    publishedOn: '2026-12-27',
    checkedOn: '2026-12-27',
  },
  {
    ...draft,
    slug: 'public-rental',
    title: '국민임대·영구임대·통합공공임대, 무엇이 다를까',
    summary: '오래 사는 공공임대 세 가지 비교',
    topic: '공공임대',
    group: ArticleGroup.KIND,
    publishedOn: '2026-12-27',
    checkedOn: '2026-12-27',
  },
  {
    ...draft,
    slug: 'youth-safe-housing',
    title: '청년안심주택, 공공임대와 민간임대는 무엇이 다를까',
    summary: '신혼부부가 신청할 수 있는 청년안심주택',
    topic: '청년안심주택',
    group: ArticleGroup.KIND,
    publishedOn: '2026-12-27',
    checkedOn: '2026-12-27',
  },
  {
    ...draft,
    slug: 'public-sale',
    title: '공공분양·지분적립형·토지임대부, 무엇이 다를까',
    summary: '처음 내는 돈과 되팔 때의 차이',
    topic: '공공분양',
    group: ArticleGroup.KIND,
    publishedOn: '2026-12-27',
    checkedOn: '2026-12-27',
  },
  {
    ...draft,
    slug: 'private-sale',
    title: '민영분양 신혼부부 특별공급, 소득이 높아도 될까',
    summary: '소득 단계와 추첨공급',
    topic: '민영분양',
    group: ArticleGroup.KIND,
    publishedOn: '2026-12-27',
    checkedOn: '2026-12-27',
  },
];
