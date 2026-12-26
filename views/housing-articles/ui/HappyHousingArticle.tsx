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
  '집이 없는 부부 가운데 혼인한 지 7년 이내이거나 6세 이하 아이가 있으면 신청할 수 있고, 결혼을 앞둔 예비부부도 돼요. 자녀가 없으면 10년, 있으면 14년까지 살 수 있어요. 금액은 지역과 크기에 따라 많이 달라요.';

const toc = [
  { id: 'example', label: '계산 예시' },
  { id: 'who', label: '누가 신청할까' },
  { id: 'period', label: '얼마나 살까' },
  { id: 'selection', label: '어떻게 뽑을까' },
  noticesTocItem,
];

const examples: { name: string; values: [string, string] }[] = [
  { name: '공고문의 기본 조건', values: ['8,400만원', '33만 6,000원'] },
  { name: '보증금을 끝까지 올리면', values: ['1억 2,400만원', '13만 6,000원'] },
  { name: '보증금을 끝까지 낮추면', values: ['1,400만원', '54만 160원'] },
];

const conditions = [
  {
    name: '집',
    text: '세대구성원 모두에게 집이 없어야 해요. 예비부부는 결혼해서 꾸릴 세대로 봐요.',
  },
  {
    name: '소득',
    text: '2인 가구는 월 645만원, 맞벌이는 762만원까지예요. 3인 가구는 816만원, 맞벌이 980만원까지예요.',
  },
  {
    name: '자산',
    text: '총자산 3억 4,500만원, 자동차 4,542만원까지예요. 2023년 3월 28일 이후 낳은 아이가 있으면 10~20% 올라가요.',
  },
  {
    name: '청약통장',
    text: '부부 가운데 한 사람이 입주 전까지 가입하면 돼요. 신청할 때 없어도 돼요.',
  },
];

const periods: { name: string; values: [string, string] }[] = [
  { name: '신혼부부·한부모가족', values: ['10년', '14년'] },
  { name: '대학생·청년', values: ['10년', '10년'] },
  { name: '고령자·주거급여수급자', values: ['20년', '20년'] },
];

const questions = [
  {
    question: '소득이 늘면 나가야 하나요?',
    answer:
      '바로 나가지는 않아요. 2년마다 계약을 다시 할 때 소득이 기준을 넘으면 넘은 만큼 임대료가 110~140%로 올라가요. SH 공고는 집이 생기거나 자동차 기준을 넘으면 나가야 한다고 적고 있어요.',
  },
  {
    question: '혼인 7년이 지나면 계약을 다시 못 하나요?',
    answer:
      '아니요. 과천주암 공고는 계약을 갱신할 때 혼인 기간, 자녀 나이, 청약통장을 다시 보지 않는다고 적고 있어요. 집이 없는지와 소득·자산은 다시 봐요.',
  },
  {
    question: '당첨되면 바로 들어갈 수 있나요?',
    answer:
      '새로 지은 집은 정해진 입주 기간에 들어가요. 예비입주자 모집은 빈집이 생기면 순번대로 계약해서 1년 넘게 걸릴 수도 있어요.',
  },
  {
    question: '여러 단지에 신청해도 되나요?',
    answer:
      '한 공고에서는 한 세대가 한 집만 신청할 수 있어요. 부부가 각각 신청해도 중복이라 모두 무효가 돼요.',
  },
];

const sources = [
  { label: '마이홈포털 행복주택 안내', url: sourceUrl.MYHOME_HAPPY },
  { label: 'LH 서울공릉, 서울양원S1BL 행복주택 공고문 3~11쪽, 30쪽', url: sourceUrl.LH_GONGNEUNG },
  { label: 'LH 과천주암 C2블록 행복주택 공고문 5~7쪽, 25쪽', url: sourceUrl.LH_GWACHEON },
  { label: 'SH 2026년 3차 행복주택 공고문 16~27쪽, 41쪽', url: sourceUrl.SH_HAPPY },
];

export default function HappyHousingArticle({ article, notices, related }: Props) {
  return (
    <ArticleView
      article={article}
      answer={answer}
      toc={toc}
      questions={questions}
      sources={sources}
      related={related}
    >
      <DetailCard id="example" title="계산 예시">
        <p className="mt-2 max-w-[42rem] leading-relaxed">
          서울공릉 행복주택의 신혼부부용 36㎡예요. 보증금을 더 내면 월세가 줄고, 덜 내면 늘어요.
        </p>
        <ComparisonTable
          caption="서울공릉 36㎡의 보증금과 월세"
          headings={['고르는 방법', '보증금', '월세']}
          rows={examples.map(({ name, values }) => ({ key: name, name, values }))}
        />
        <p className="text-hub-muted mt-3 max-w-[42rem] text-sm leading-relaxed">
          보증금을 올릴 때는 연 6%, 낮출 때는 연 3.5%로 계산해요. 올리는 쪽의 비율이 더 높아서, 대출
          이자가 연 6%보다 낮으면 보증금을 올리는 편이 매달 나가는 돈이 적어요.
        </p>
      </DetailCard>

      <DetailCard id="who" title="누가 신청할까">
        <dl className="divide-hub-canvas mt-2 max-w-[42rem] divide-y">
          {conditions.map(({ name, text }) => (
            <div key={name} className="py-3">
              <dt className="font-bold">{name}</dt>
              <dd className="mt-0.5 leading-relaxed">{text}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-2 max-w-[42rem] leading-relaxed">
          부모님과 같은 등본에 있다면{' '}
          <ArticleLink slug="homeless-household">부모님 집도 함께 봐요</ArticleLink>. 결혼 전이고
          대학생이나 청년으로 신청하면 본인에게만 집이 없으면 돼요.
        </p>
      </DetailCard>

      <DetailCard id="period" title="얼마나 살까">
        <p className="mt-2 max-w-[42rem] leading-relaxed">
          2년씩 계약하고, 자격이 맞으면 아래 기간까지 다시 계약해요.
        </p>
        <ComparisonTable
          caption="행복주택에 살 수 있는 최대 기간"
          headings={['계층', '자녀 없음', '자녀 있음']}
          rows={periods.map(({ name, values }) => ({ key: name, name, values }))}
        />
        <p className="text-hub-muted mt-3 max-w-[42rem] text-sm leading-relaxed">
          SH 공고는 행복주택에 살면서 2024년 이후 아이를 낳으면 그 아이가 성년이 될 때까지 살 수
          있다고 적고 있어요. 행복주택에 산 적이 있으면 그 기간도 더해서 세요.
        </p>
      </DetailCard>

      <DetailCard id="selection" title="어떻게 뽑을까">
        <p className="mt-2 max-w-[42rem] leading-relaxed">
          공고에 적힌 지역 순위가 먼저이고, 같은 순위에서는 추첨해요. 단지가 있는 지역이나 붙어 있는
          지역에 살거나 그곳에서 일하면 1순위예요. 2세 미만 아이가 있는 집에는 물량의 일부를 먼저
          배정해요. 새로 짓는 단지는 거주 기간과 통장 납입 횟수로 점수를 매기는 우선공급을 따로
          두기도 해요.
        </p>
      </DetailCard>

      <NoticesCard costs={notices} />
    </ArticleView>
  );
}
