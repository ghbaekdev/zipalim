import type { IncomeNotice } from '@/widgets/article-notices/lib/pickArticleNotices';
import ComparisonTable from '@/widgets/article-notices/ui/ComparisonTable';

import type { HousingArticle } from '@/entities/housing-articles/model/articles';

import DetailCard from '@/shared/ui/DetailCard';

import { sourceUrl } from '../model/articleSources';
import ArticleLink from './ArticleLink';
import ArticleView from './ArticleView';
import NoticesCard, { noticesTocItem } from './NoticesCard';

type Props = { article: HousingArticle; notices: IncomeNotice[]; related: HousingArticle[] };

const answer =
  '2세 미만 아이가 있으면 신생아, 혼인한 지 7년 이내면 신혼부부, 세대 모두 집을 가진 적이 없으면 생애최초를 살펴보세요. 한 단지에서 특별공급은 하나만 고를 수 있어서, 여러 유형에 해당하면 뽑는 순서를 견줘 봐야 해요.';

const toc = [
  { id: 'example', label: '우리 집은 무엇부터' },
  { id: 'requirements', label: '유형별 자격' },
  { id: 'order', label: '뽑는 순서' },
  { id: 'income', label: '소득 기준' },
  noticesTocItem,
];

const examples = [
  {
    home: '결혼 3년 차, 자녀 없음, 집을 가진 적 없음',
    advice:
      '신혼부부와 생애최초를 견줘 보세요. 신혼부부는 자녀가 있는 부부가 1순위라 뒤로 밀려요. 생애최초는 자녀가 순서에 들어가지 않아요.',
  },
  {
    home: '결혼 5년 차, 두 살이 안 된 아이가 있음',
    advice:
      '신생아와 신혼부부를 견줘 보세요. 신혼부부에서도 1순위이고, 신생아는 2세 미만 자녀가 있는 집끼리 겨뤄요.',
  },
  {
    home: '결혼 9년 차, 자녀 한 명, 집을 가진 적 없음',
    advice:
      '생애최초를 살펴보세요. 공공분양은 자녀가 6세 이하면 결혼한 지 7년이 넘어도 신혼부부로 신청할 수 있어요.',
  },
];

const requirements: { name: string; values: [string, string] }[] = [
  {
    name: '신혼부부',
    values: [
      '혼인 7년 이내이거나 6세 이하 자녀. 예비신혼부부도 가능. 통장 6개월·6회',
      '혼인 7년 이내. 통장 6개월과 예치금',
    ],
  },
  {
    name: '생애최초',
    values: [
      '세대 모두 집을 가진 적 없음. 결혼했거나 미혼 자녀가 있음. 소득세 5년. 1순위 통장에 저축 600만원',
      '세대 모두 집을 가진 적 없음. 소득세 5년. 무주택세대주. 통장 24개월',
    ],
  },
  {
    name: '신생아',
    values: [
      '2세 미만 자녀나 태아. 통장 6개월·6회',
      '2세 미만 자녀나 태아. 무주택세대주. 통장 24개월',
    ],
  },
];

const shares: { name: string; note: string; values: [string, string] }[] = [
  { name: '우선공급', note: '소득이 낮은 집부터', values: ['70%', '50%'] },
  { name: '일반공급', note: '소득이 조금 더 높은 집까지', values: ['20%', '20%'] },
  { name: '추첨공급', note: '앞에서 떨어진 집도 다시 들어가요', values: ['10%', '30%'] },
];

const orders = [
  {
    name: '공공분양 신혼부부',
    order:
      '자녀가 있는 부부가 1순위예요. 소득, 자녀, 거주 기간, 통장 납입 횟수, 혼인 기간으로 점수를 매겨요.',
  },
  {
    name: '민영분양 신혼부부',
    order:
      '자녀가 있는 부부가 1순위예요. 같은 순위에서는 사는 지역, 미성년 자녀 수, 추첨 순서로 뽑아요.',
  },
  {
    name: '민영분양 생애최초·신생아',
    order: '점수 없이 사는 지역을 먼저 보고 추첨으로 뽑아요.',
  },
];

const incomes: { name: string; note: string; values: [string, string] }[] = [
  {
    name: '공공분양 신혼부부·생애최초',
    note: '우선 → 일반 → 추첨',
    values: ['100% → 130% → 130%', '120% → 140% → 200%'],
  },
  {
    name: '공공분양 신생아',
    note: '우선 → 일반 → 추첨',
    values: ['100% → 140% → 140%', '120% → 150% → 200%'],
  },
  {
    name: '민영분양 신혼부부',
    note: '우선 → 일반',
    values: ['100% → 140%', '120% → 160%'],
  },
  {
    name: '민영분양 생애최초·신생아',
    note: '우선 → 일반',
    values: ['130% → 160%', '130% → 160%'],
  },
];

const questions = [
  {
    question: '특별공급을 두 가지 신청해도 되나요?',
    answer:
      '한 사람이 같은 단지에 특별공급을 둘 이상 넣으면 모두 무효가 될 수 있어요. 특별공급 하나와 일반공급 하나는 함께 신청할 수 있고, 특별공급에 당첨되면 일반공급에서는 빠져요.',
  },
  {
    question: '부부가 각각 신청해도 되나요?',
    answer:
      '네. 당첨자 발표일이 같은 단지에 부부가 각각 신청할 수 있어요. 둘 다 당첨되면 먼저 접수한 쪽만 인정해요. 부모님처럼 부부가 아닌 세대원과 함께 당첨되면 모두 부적격이 될 수 있어요.',
  },
  {
    question: '특별공급은 여러 번 당첨될 수 있나요?',
    answer:
      '원칙은 한 세대에 한 번이에요. 2024년 6월 19일 이후 아이를 낳았거나 배우자가 결혼 전에 당첨된 경우처럼 다시 신청할 수 있는 예외가 있으니 공고문의 특례를 확인하세요.',
  },
];

const sources = [
  {
    label: 'LH 수원당수 B-3블록 공공분양주택 공고문 2~3쪽, 14~25쪽',
    url: sourceUrl.LH_DANGSU,
  },
  { label: '서대문포레스트힐 중앙하이츠 공고문 2~20쪽', url: sourceUrl.SEODAEMUN },
];

export default function SpecialSupplyArticle({ article, notices, related }: Props) {
  return (
    <ArticleView
      article={article}
      answer={answer}
      toc={toc}
      questions={questions}
      sources={sources}
      related={related}
    >
      <DetailCard id="example" title="우리 집은 무엇부터 볼까">
        <ul className="divide-hub-canvas mt-2 max-w-[42rem] divide-y">
          {examples.map(({ home, advice }) => (
            <li key={home} className="py-3">
              <p className="leading-normal font-bold">{home}</p>
              <p className="mt-1 leading-relaxed">{advice}</p>
            </li>
          ))}
        </ul>
      </DetailCard>

      <DetailCard id="requirements" title="유형별 자격">
        <p className="mt-2 max-w-[42rem] leading-relaxed">
          세 유형 모두 세대구성원에게 집이 없어야 해요. 부모님과 함께 산다면{' '}
          <ArticleLink slug="homeless-household">무주택세대구성원</ArticleLink>부터 확인하세요.
        </p>
        <ComparisonTable
          caption="공공분양과 민영분양의 특별공급 자격"
          headings={['유형', '공공분양', '민영분양']}
          rows={requirements.map(({ name, values }) => ({ key: name, name, values }))}
        />
        <p className="text-hub-muted mt-3 max-w-[42rem] text-sm leading-relaxed">
          공공분양은 수원당수 B-3블록, 민영분양은 서울 서대문포레스트힐 공고문이에요. 통장 가입
          기간과 예치금은 지역에 따라 달라요.
        </p>
      </DetailCard>

      <DetailCard id="order" title="뽑는 순서">
        <p className="mt-2 max-w-[42rem] leading-relaxed">
          유형마다 물량을 셋으로 나눠 차례로 뽑아요. 앞에서 떨어지면 다음 단계에서 다시 겨뤄요.
        </p>
        <ComparisonTable
          caption="특별공급 물량을 나누는 비율"
          headings={['단계', '공공분양', '민영분양']}
          rows={shares.map((share) => ({ key: share.name, ...share }))}
        />
        <dl className="divide-hub-canvas mt-4 max-w-[42rem] divide-y">
          {orders.map(({ name, order }) => (
            <div key={name} className="py-3">
              <dt className="font-bold">{name}</dt>
              <dd className="mt-0.5 leading-relaxed">{order}</dd>
            </div>
          ))}
        </dl>
      </DetailCard>

      <DetailCard id="income" title="소득 기준">
        <p className="mt-2 max-w-[42rem] leading-relaxed">
          도시근로자 월평균소득과 견준 비율이에요. 금액으로 바꾼 값은{' '}
          <ArticleLink slug="income-limits">신혼부부 소득 기준</ArticleLink>에 있어요.
        </p>
        <ComparisonTable
          caption="특별공급 유형별 소득 비율"
          headings={['유형', '한 사람 소득', '맞벌이']}
          rows={incomes.map((income) => ({ key: income.name, ...income }))}
        />
        <p className="text-hub-muted mt-3 max-w-[42rem] text-sm leading-relaxed">
          민영분양은 소득이 이보다 높아도 세대의 부동산이 3억 3,100만원 이하면 추첨공급에 들어갈 수
          있어요. 민영분양 신혼부부가 맞벌이라면 한 사람의 소득이 우선공급은 100%, 일반공급은 140%를
          넘지 않아야 해요.
        </p>
      </DetailCard>

      <NoticesCard incomes={notices} />
    </ArticleView>
  );
}
