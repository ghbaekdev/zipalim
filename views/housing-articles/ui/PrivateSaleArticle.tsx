import type { IncomeNotice } from '@/widgets/article-notices/lib/pickArticleNotices';
import ComparisonTable from '@/widgets/article-notices/ui/ComparisonTable';

import type { HousingArticle } from '@/entities/housing-articles/model/articles';

import DetailCard from '@/shared/ui/DetailCard';

import { sourceUrl } from '../model/articleSources';
import ArticleLink from './ArticleLink';
import ArticleView from './ArticleView';
import NoticesCard, { noticesTocItem } from './NoticesCard';
import TermList from './TermList';

type Props = { article: HousingArticle; notices: IncomeNotice[]; related: HousingArticle[] };

const answer =
  '네, 신청할 수 있어요. 소득이 기준을 넘어도 세대가 가진 부동산이 3억 3,100만원 이하면 추첨공급에 들어가요. 신혼부부 특별공급 물량의 30%가 추첨 몫이에요. 다만 이 30%를 놓고 앞 단계에서 떨어진 부부와 함께 추첨해요.';

const toc = [
  { id: 'steps', label: '소득에 따라 나뉘는 세 단계' },
  { id: 'example', label: '우리 집은 어느 단계일까' },
  { id: 'property', label: '부동산 3억 3,100만원은 어떻게 볼까' },
  { id: 'order', label: '같은 단계에서는 누가 먼저일까' },
  { id: 'firstHome', label: '생애최초로 신청하는 편이 나을까' },
  noticesTocItem,
];

const steps: { name: string; note?: string; values: [string, string] }[] = [
  {
    name: '우선공급',
    note: '물량의 50%. 도시근로자 월평균의 100%, 맞벌이 120%',
    values: ['753만 3,763원 이하', '904만 516원 이하'],
  },
  {
    name: '일반공급',
    note: '물량의 20%. 140%, 맞벌이 160%',
    values: ['1,054만 7,268원 이하', '1,205만 4,021원 이하'],
  },
  {
    name: '추첨공급',
    note: '물량의 30%. 부동산 3억 3,100만원 이하',
    values: ['그보다 높아도 됨', '그보다 높아도 됨'],
  },
];

const examples: { name: string; note?: string; values: [string, string] }[] = [
  { name: '450만원 + 400만원', values: ['우선공급', '합계 850만원. 맞벌이 120% 안'] },
  { name: '600만원 + 500만원', values: ['일반공급', '합계 1,100만원. 맞벌이 160% 안'] },
  { name: '700만원 + 600만원', values: ['추첨공급', '합계 1,300만원. 부동산 기준을 봐요'] },
];

const property = [
  {
    term: '건물과 땅만 봐요',
    text: '세대가 가진 모든 건물과 땅의 값을 더해요. 예금, 주식, 전세보증금, 자동차는 이 기준에 들어가지 않아요.',
  },
  {
    term: '산 값이 아니라 공시된 값이에요',
    text: '건물은 시가표준액, 땅은 공시지가에 면적을 곱한 금액으로 봐요.',
  },
  {
    term: '집이 없어도 해당될 수 있어요',
    text: '신혼부부 특별공급은 세대 모두 집이 없어야 해요. 그래서 여기서는 주로 상가, 오피스텔, 땅이 문제가 돼요. 같은 등본에 있는 부모님의 땅도 확인하세요.',
  },
  {
    term: '빼 주는 땅',
    text: '농지대장에 농업인으로 올라 있는 소유자의 농지, 도로로 쓰는 땅처럼 공고문에 정한 경우는 빼요.',
  },
];

const orders: { name: string; note?: string; values: [string, string] }[] = [
  {
    name: '우선공급·일반공급',
    values: ['순위 → 지역 → 미성년 자녀 수 → 추첨', '2순위라 자녀가 있는 부부 다음'],
  },
  { name: '추첨공급', values: ['지역 → 추첨', '자녀가 있는 부부와 같은 조건'] },
];

const firstHome: { name: string; note?: string; values: [string, string] }[] = [
  { name: '우선공급 소득', values: ['100%, 맞벌이 120%', '130%'] },
  { name: '일반공급 소득', values: ['140%, 맞벌이 160%', '160%'] },
  { name: '혼인 기간', values: ['7년 이내', '제한 없음'] },
  { name: '집을 가진 적', values: ['지금 세대 모두 없으면 됨', '세대 모두 가진 적이 없어야 함'] },
  { name: '세대주', values: ['아니어도 됨', '무주택세대주여야 함'] },
  {
    name: '청약통장',
    note: '지역과 면적에 맞는 예치금도 있어야 해요',
    values: ['6개월', '24개월'],
  },
  { name: '자녀', values: ['있으면 먼저 뽑음', '순위에 넣지 않음'] },
];

const questions = [
  {
    question: '예비신혼부부도 신청할 수 있나요?',
    answer:
      '민영분양 신혼부부 특별공급은 공고일에 혼인신고가 되어 있어야 해요. 결혼을 앞두고 있다면 공공분양의 신혼부부 특별공급을 보세요.',
  },
  {
    question: '부부가 각각 신청해도 되나요?',
    answer:
      '네. 당첨자 발표일이 같은 집에 부부가 각각 신청할 수 있어요. 둘 다 당첨되면 먼저 접수한 쪽만 유효해요.',
  },
  {
    question: '특별공급에 떨어지면 일반공급은요?',
    answer:
      '같은 집에 특별공급과 일반공급을 한 건씩 신청할 수 있어요. 접수일이 다르니 일반공급도 따로 신청해야 해요. 특별공급에 당첨되면 일반공급에서는 빠져요.',
  },
  {
    question: '결혼 전에 당첨된 적이 있으면 안 되나요?',
    answer:
      '신혼부부 특별공급은 결혼 전 당첨 이력이 있어도 한 번은 신청할 수 있어요. 신청할 때 “혼인특례”를 골라야 하고 나중에 바꿀 수 없어요.',
  },
];

const sources = [
  { label: '서대문 민영분양 공고문 1~5쪽, 11~12쪽, 15~20쪽', url: sourceUrl.SEODAEMUN },
  { label: '대전도안 라온프라이빗 민영분양 공고문 3쪽, 13쪽', url: sourceUrl.DAEJEON },
  { label: '천안역 파크드림 리센트 민영분양 공고문 15쪽, 23쪽', url: sourceUrl.CHEONAN },
];

export default function PrivateSaleArticle({ article, notices, related }: Props) {
  return (
    <ArticleView
      article={article}
      answer={answer}
      toc={toc}
      questions={questions}
      sources={sources}
      related={related}
    >
      <DetailCard id="steps" title="소득에 따라 나뉘는 세 단계">
        <p className="mt-2 max-w-[42rem] leading-relaxed">
          부부의 월소득을 더해 어느 단계인지 찾으세요. 맞벌이는 기준이 더 높아요.
        </p>
        <ComparisonTable
          caption="민영분양 신혼부부 특별공급의 소득 단계"
          headings={['단계', '한 사람만 소득', '맞벌이']}
          rows={steps.map((row) => ({ key: row.name, ...row }))}
        />
        <p className="text-hub-muted mt-3 max-w-[42rem] text-sm leading-relaxed">
          3인 이하 가구의 금액이라 부부 둘이어도 이 기준을 써요. 4인 가구의 100%는 880만
          2,202원이에요. 맞벌이는 한 사람의 소득도 우선공급은 100%, 일반공급은 140%를 넘지 않아야
          해요.
        </p>
      </DetailCard>

      <DetailCard id="example" title="우리 집은 어느 단계일까">
        <p className="mt-2 max-w-[42rem] leading-relaxed">부부 둘이 사는 경우로 계산했어요.</p>
        <ComparisonTable
          caption="월소득에 따른 단계 예시"
          headings={['부부의 월소득', '단계', '이유']}
          rows={examples.map((row) => ({ key: row.name, ...row }))}
        />
        <p className="text-hub-muted mt-3 max-w-[42rem] text-sm leading-relaxed">
          이해를 돕기 위해 만든 예시예요. 소득은 전년도 기준 세전 금액이에요. 근로자는
          원천징수영수증의 총급여를 일한 달수로 나눠요.
        </p>
      </DetailCard>

      <DetailCard id="property" title="부동산 3억 3,100만원은 어떻게 볼까">
        <TermList items={property} />
        <p className="text-hub-muted mt-3 max-w-[42rem] text-sm leading-relaxed">
          소득이 우선공급이나 일반공급 기준에 들면 부동산은 보지 않아요.
        </p>
      </DetailCard>

      <DetailCard id="order" title="같은 단계에서는 누가 먼저일까">
        <ComparisonTable
          caption="단계별로 뽑는 순서"
          headings={['단계', '뽑는 순서', '자녀가 없는 부부']}
          rows={orders.map((row) => ({ key: row.name, ...row }))}
        />
        <p className="mt-2 max-w-[42rem] leading-relaxed">
          지금 배우자와 결혼한 뒤 낳은 미성년 자녀가 있으면 1순위예요. 태아와 입양한 아이도 세요.
          추첨공급은 순위를 따지지 않아서, 자녀가 없는 부부에게는 이 단계가 기회예요. 앞 단계에서
          떨어지면 따로 신청하지 않아도 다음 단계에 들어가요.
        </p>
        <p className="text-hub-muted mt-3 max-w-[42rem] text-sm leading-relaxed">
          서대문 공고는 서울에 2년 이상 산 사람을 먼저 뽑아요. 지역 기준은 단지마다 달라요.
        </p>
      </DetailCard>

      <DetailCard id="firstHome" title="생애최초로 신청하는 편이 나을까">
        <p className="mt-2 max-w-[42rem] leading-relaxed">
          둘 다 자격이 되면 소득과 통장 가입 기간을 견주어 보세요.
        </p>
        <ComparisonTable
          caption="민영분양 신혼부부와 생애최초 특별공급 비교"
          headings={['항목', '신혼부부', '생애최초']}
          rows={firstHome.map((row) => ({ key: row.name, ...row }))}
        />
        <p className="mt-2 max-w-[42rem] leading-relaxed">
          다른 특별공급까지 견주려면{' '}
          <ArticleLink slug="special-supply">특별공급 비교 글</ArticleLink>을 보세요.
        </p>
      </DetailCard>

      <NoticesCard incomes={notices} />
    </ArticleView>
  );
}
