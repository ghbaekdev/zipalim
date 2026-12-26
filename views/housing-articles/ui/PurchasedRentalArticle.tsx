import type { CostNotice } from '@/widgets/article-notices/lib/pickArticleNotices';
import ComparisonTable from '@/widgets/article-notices/ui/ComparisonTable';

import type { HousingArticle } from '@/entities/housing-articles/model/articles';

import DetailCard from '@/shared/ui/DetailCard';

import { sourceUrl } from '../model/articleSources';
import ArticleLink from './ArticleLink';
import ArticleView from './ArticleView';
import NoticesCard, { noticesTocItem } from './NoticesCard';

type Props = { article: HousingArticle; notices: CostNotice[]; related: HousingArticle[] };

const answer =
  'Ⅰ은 소득이 낮은 부부가 적은 보증금과 월세로 최장 20년 사는 집이에요. Ⅱ(전세형)는 소득이 더 높아도 신청할 수 있고, 보증금을 많이 내는 대신 월세가 적어요. 최장 10년, 자녀가 있으면 14년 살 수 있어요. 둘을 함께 신청할 수는 없어요.';

const toc = [
  { id: 'example', label: '금액 예시' },
  { id: 'compare', label: 'Ⅰ과 Ⅱ 비교' },
  { id: 'ranks', label: '순위와 점수' },
  { id: 'choose', label: '집을 고르는 방법' },
  noticesTocItem,
];

const TYPE_1 = 'Ⅰ';
const TYPE_2 = 'Ⅱ(전세형)';

const examples: { name: string; values: [string, string] }[] = [
  { name: '보증금', values: ['626만~806만원', '8,658만원'] },
  { name: '월세', values: ['17만 9,420~24만 7,740원', '9만 7,320원'] },
];

const comparison: { name: string; note?: string; values: [string, string] }[] = [
  { name: '임대료 수준', values: ['시세의 30~40%', '시세의 70~80%'] },
  {
    name: '소득 한도',
    note: '2인 가구, 한 사람 소득 / 맞벌이',
    values: ['469만 / 586만원', '821만 / 1,231만원'],
  },
  { name: '총자산', values: ['3억 4,500만원까지', '3억 6,200만원까지'] },
  { name: '자동차', values: ['4,542만원까지', '따로 없고 총자산에 더해요'] },
  { name: '사는 기간', values: ['최장 20년', '최장 10년, 자녀가 있으면 14년'] },
  { name: '보증금 조정', values: ['올리거나 낮출 수 있어요', '낮추기만 할 수 있어요'] },
];

const ranks = [
  { rank: '1순위', who: '2년 안에 아이를 낳은 집(태아 포함), 지원대상 한부모가족' },
  { rank: '2순위', who: '미성년 자녀가 있는 신혼부부, 6세 이하 자녀가 있는 한부모가족' },
  { rank: '3순위', who: '자녀가 없는 신혼부부와 예비신혼부부' },
  { rank: '4순위', who: '결혼한 지 7년이 넘었고 6세 이하 자녀가 있는 부부' },
  { rank: '5순위', who: '그 밖의 부부. Ⅱ(전세형)에만 있어요' },
];

const questions = [
  {
    question: 'Ⅰ과 Ⅱ를 둘 다 신청해도 되나요?',
    answer:
      '안 돼요. 공고문에 두 공고를 중복 신청할 수 없다고 적혀 있어요. 한 공고 안에서도 한 세대가 한 곳만 신청할 수 있어요.',
  },
  {
    question: '아이가 없으면 당첨되기 어렵나요?',
    answer:
      '자녀가 없는 신혼부부는 3순위라, 1·2순위 신청자가 많은 지역에서는 차례가 오지 않을 수 있어요. 공급하는 집의 3배수를 예비입주자로 뽑으니 신청한 지역의 집 수를 함께 보세요.',
  },
  {
    question: '아이를 낳으면 더 오래 살 수 있나요?',
    answer:
      '살면서 2024년 이후에 아이를 낳으면 그 아이가 성년이 되기 전까지 계속 다시 계약할 수 있어요.',
  },
  {
    question: '미리내집도 매입임대인가요?',
    answer:
      '이름에 “일반주택형”이 붙은 미리내집은 SH가 신혼부부에게 빌려주는 비아파트예요. 2026년 제2차 공고는 순위가 다섯 단계이고 최장 10년, 자녀가 있으면 14년으로 Ⅱ(전세형)와 비슷해요. 아파트인 장기전세주택2 미리내집과는 다른 공고예요.',
  },
];

const sources = [
  {
    label: 'LH 충북지역본부 신혼·신생아 매입임대주택Ⅰ 공고문 1~3쪽, 7쪽',
    url: sourceUrl.LH_CHUNGBUK_1,
  },
  {
    label: 'LH 충북지역본부 신혼·신생아 매입임대주택Ⅱ(전세형) 공고문 1~3쪽',
    url: sourceUrl.LH_CHUNGBUK_2,
  },
  { label: 'SH 2026년 제2차 일반주택형 미리내집 공고문 9~15쪽', url: sourceUrl.SH_MIRINAE },
];

export default function PurchasedRentalArticle({ article, notices, related }: Props) {
  return (
    <ArticleView
      article={article}
      answer={answer}
      toc={toc}
      questions={questions}
      sources={sources}
      related={related}
    >
      <DetailCard id="example" title="금액 예시">
        <p className="mt-2 max-w-[42rem] leading-relaxed">
          청주시 서원구에서 같은 때 나온 두 공고예요. Ⅰ은 서원구에 나온 집들의 범위이고, Ⅱ는
          산남동의 60㎡ 아파트 한 채예요.
        </p>
        <ComparisonTable
          caption="청주시 서원구 매입임대의 보증금과 월세"
          headings={['내는 돈', TYPE_1, TYPE_2]}
          rows={examples.map(({ name, values }) => ({ key: name, name, values }))}
        />
        <p className="text-hub-muted mt-3 max-w-[42rem] text-sm leading-relaxed">
          Ⅰ은 시세의 40%, Ⅱ는 시세의 80%로 빌리는 경우예요. Ⅱ는 이름이 전세형이지만 매달 내는 돈도
          있어요. 크기와 위치가 달라서 어느 쪽이 싸다고 바로 견줄 수는 없어요.
        </p>
      </DetailCard>

      <DetailCard id="compare" title="Ⅰ과 Ⅱ 비교">
        <p className="mt-2 max-w-[42rem] leading-relaxed">
          둘 다 LH가 사 둔 다세대주택, 오피스텔, 아파트 같은 집을 빌려줘요. 집이 없는 신혼부부,
          예비신혼부부, 한부모가족, 아이가 있는 부부가 신청할 수 있어요. 부모님과 함께 산다면{' '}
          <ArticleLink slug="homeless-household">무주택세대구성원</ArticleLink>인지 먼저 확인하세요.
        </p>
        <ComparisonTable
          caption="신혼·신생아 매입임대 Ⅰ과 Ⅱ 비교"
          headings={['항목', TYPE_1, TYPE_2]}
          rows={comparison.map((row) => ({ key: row.name, ...row }))}
        />
        <p className="text-hub-muted mt-3 max-w-[42rem] text-sm leading-relaxed">
          Ⅱ는 소득이 도시근로자 월평균의 80%를 넘으면 시세의 80%, 그 아래면 70%로 빌려요. 자산
          기준은 2023년 3월 28일 이후 낳은 아이가 있으면 올라가요.
        </p>
      </DetailCard>

      <DetailCard id="ranks" title="순위와 점수">
        <dl className="divide-hub-canvas mt-2 max-w-[42rem] divide-y">
          {ranks.map(({ rank, who }) => (
            <div key={rank} className="flex gap-4 py-3">
              <dt className="shrink-0 font-bold">{rank}</dt>
              <dd className="leading-relaxed">{who}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-2 max-w-[42rem] leading-relaxed">
          같은 순위에서는 자녀 수, 청약통장 납입 횟수, 그 지역에 산 기간으로 점수를 매겨요. 통장을
          24회 이상 넣었거나 그 시·군에 5년 넘게 살았으면 각각 가장 높은 3점이에요. 점수가 같으면
          항목 순서대로 견주고, 그래도 같으면 추첨해요.
        </p>
      </DetailCard>

      <DetailCard id="choose" title="집을 고르는 방법">
        <p className="mt-2 max-w-[42rem] leading-relaxed">
          신청할 때 집을 고르지 않아요. 지역만 골라 신청하고 예비 순번을 받으면, 순번대로 비어 있는
          집을 둘러보고 골라 계약해요. 충북 공고의 순번은 발표한 날부터 60일 동안만 쓸 수 있고,
          계약하면 60일 안에 입주해야 해요.
        </p>
      </DetailCard>

      <NoticesCard costs={notices} />
    </ArticleView>
  );
}
