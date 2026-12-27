import ComparisonTable from '@/widgets/article-notices/ui/ComparisonTable';

import type { HousingArticle } from '@/entities/housing-articles/model/articles';

import DetailCard from '@/shared/ui/DetailCard';

import { sourceUrl } from '../model/articleSources';
import ArticleView from './ArticleView';
import TermList from './TermList';

type Props = { article: HousingArticle; related: HousingArticle[] };

const answer =
  'LH 임대주택은 보증금을 1,000만원 올리면 월세가 5만원 줄어요. 연 6%로 계산하기 때문이에요. 반대로 1,000만원 낮추면 월세가 약 2만 9,000원 늘어요. 얼마까지 바꿀 수 있는지와 비율은 유형과 공고마다 달라요.';

const toc = [
  { id: 'example', label: '계산 예시' },
  { id: 'formula', label: '계산하는 법' },
  { id: 'loan', label: '대출을 받아 올려도 이득일까' },
  { id: 'types', label: '유형마다 다른 점' },
  { id: 'when', label: '언제 바꿀 수 있을까' },
];

const examples: { name: string; note?: string; values: [string, string] }[] = [
  { name: '공고문의 기본 조건', values: ['8,400만원', '33만 6,000원'] },
  {
    name: '보증금을 4,000만원 올리면',
    note: '올릴 수 있는 최대예요',
    values: ['1억 2,400만원', '13만 6,000원'],
  },
  {
    name: '보증금을 7,000만원 낮추면',
    note: '낮출 수 있는 최대예요',
    values: ['1,400만원', '54만 160원'],
  },
];

const formulas = [
  {
    term: '보증금을 올릴 때',
    text: '올린 보증금 × 6% ÷ 12가 줄어드는 월세예요. 4,000만원이면 매달 20만원이 줄어요.',
  },
  {
    term: '보증금을 낮출 때',
    text: '낮춘 보증금 × 3.5% ÷ 12가 늘어나는 월세예요. 7,000만원이면 매달 20만 4,160원쯤 늘어요.',
  },
];

const types: { name: string; note?: string; values: [string, string] }[] = [
  { name: 'LH 행복주택', values: ['6% (공고문의 금액까지)', '3.5% (공고문의 금액까지)'] },
  {
    name: 'SH 행복주택',
    note: '서울리츠 단지는 20%까지예요',
    values: ['6% (월세의 절반까지)', '2.5% (보증금의 절반까지)'],
  },
  { name: '국민임대·통합공공임대', values: ['6%', '3.5%'] },
  {
    name: '신혼·신생아 매입임대Ⅰ',
    note: 'LH 공고. 10만원 단위로 바꿔요',
    values: ['6% (월세의 60%까지)', '3.5% (보증금의 90%까지)'],
  },
  {
    name: '신혼·신생아 매입임대Ⅱ 전세형',
    note: 'LH 공고',
    values: ['올릴 수 없음', '3.5% (보증금의 90%까지)'],
  },
  { name: '일반주택형 미리내집', values: ['6.7% (월세의 80%까지)', '2.5% (보증금의 60%까지)'] },
  { name: '장기전세', values: ['월세가 없음', 'GH 공고는 바꿀 수 없음'] },
  { name: '청년안심주택 공공임대', values: ['6% (월세의 절반까지)', '2.5% (보증금의 절반까지)'] },
  {
    name: '청년안심주택 민간임대',
    note: '보증금 비율 30·50·70%처럼 정해진 조건에서 골라요',
    values: ['계약할 때 비율을 선택', '계약할 때 비율을 선택'],
  },
  {
    name: '지분적립형 분양',
    note: '공공 지분을 쓰는 값으로 내는 보증금이에요',
    values: ['월세로 바꾼 만큼만', '3.5% (보증금의 80%까지)'],
  },
];

const questions = [
  {
    question: '월세를 0원으로 만들 수 있나요?',
    answer:
      '보통은 안 돼요. 공고마다 올릴 수 있는 한도가 있어서 월세가 얼마쯤 남아요. 월세가 없는 집을 찾는다면 장기전세를 보세요.',
  },
  {
    question: '올린 보증금은 돌려받나요?',
    answer: '네. 보증금이라서 나갈 때 돌려받아요. 월세로 낸 돈은 돌려받지 못해요.',
  },
  {
    question: '전환 비율은 계속 같은가요?',
    answer:
      '아니요. 비율이 바뀌면 바뀐 비율로 다시 계산해요. 예비입주자라면 계약할 때의 금액과 비율을 다시 확인하세요.',
  },
];

const sources = [
  { label: 'LH 서울공릉, 서울양원S1BL 행복주택 공고문 3~4쪽', url: sourceUrl.LH_GONGNEUNG },
  { label: 'SH 2026년 3차 행복주택 공고문 14쪽', url: sourceUrl.SH_HAPPY },
  { label: 'LH 하남풍산3단지 국민임대 공고문', url: sourceUrl.LH_HANAM },
  { label: 'LH 제천서부 통합공공임대 공고문', url: sourceUrl.LH_JECHEON },
  { label: 'LH 충북 신혼·신생아 매입임대Ⅰ 공고문 1쪽', url: sourceUrl.LH_CHUNGBUK_1 },
  { label: 'LH 충북 신혼·신생아 매입임대Ⅱ 공고문 1쪽', url: sourceUrl.LH_CHUNGBUK_2 },
  { label: 'SH 일반주택형 미리내집 공고문 7쪽', url: sourceUrl.SH_MIRINAE },
  { label: 'GH 힐스테이트 구리역 장기전세 공고문 2쪽', url: sourceUrl.GH_GURI },
  { label: 'SH 2026년 2차 청년안심주택 공공임대 공고문 29쪽', url: sourceUrl.SOCO_PUBLIC },
  {
    label: '화랑대역 에이트플레이스 청년안심주택 민간임대 공고문 3쪽',
    url: sourceUrl.SOCO_HWARANGDAE,
  },
  { label: 'GH 광교 A17블록 지분적립형 공고문 2쪽, 8쪽', url: sourceUrl.GH_GWANGGYO },
  { label: 'SH 고덕강일 3단지 토지임대부 공고문 52쪽', url: sourceUrl.SH_GODEOK },
];

export default function DepositAndRentArticle({ article, related }: Props) {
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
          서울공릉 행복주택의 신혼부부용 36㎡예요. 100만원 단위로 바꿀 수 있어요.
        </p>
        <ComparisonTable
          caption="서울공릉 36㎡의 보증금과 월세"
          headings={['고르는 방법', '보증금', '월세']}
          rows={examples.map((row) => ({ key: row.name, ...row }))}
        />
      </DetailCard>

      <DetailCard id="formula" title="계산하는 법">
        <TermList items={formulas} />
        <p className="text-hub-muted mt-3 max-w-[42rem] text-sm leading-relaxed">
          내집알림의 공고 상세에서는 보증금을 움직이며 월세를 바로 계산할 수 있어요. 전환 비율이
          공고문에 있는 집만 나와요.
        </p>
      </DetailCard>

      <DetailCard id="loan" title="대출을 받아 올려도 이득일까">
        <p className="mt-2 max-w-[42rem] leading-relaxed">
          대출 이자가 전환 비율보다 낮으면 매달 나가는 돈이 줄어요. 연 4%로 4,000만원을 빌려 위의 집
          보증금을 올리면 이자는 매달 약 13만 3,000원, 줄어드는 월세는 20만원이에요. 매달 약 6만
          7,000원을 아끼는 셈이에요.
        </p>
        <p className="mt-2 max-w-[42rem] leading-relaxed">
          낮추는 쪽은 반대로 보세요. 보증금을 덜 내고 남긴 돈으로 연 3.5%보다 많이 벌거나, 그보다
          비싼 빚을 갚을 수 있을 때 이득이에요.
        </p>
        <p className="text-hub-muted mt-3 max-w-[42rem] text-sm leading-relaxed">
          연 4%는 계산을 위해 정한 값이에요. 실제 금리와 한도는 은행에서 확인하세요.
        </p>
      </DetailCard>

      <DetailCard id="types" title="유형마다 다른 점">
        <p className="mt-2 max-w-[42rem] leading-relaxed">
          비율은 연 이율이에요. 괄호는 바꿀 수 있는 한도예요.
        </p>
        <ComparisonTable
          caption="주택 유형별 전환 비율과 한도"
          headings={['유형', '보증금을 올릴 때', '보증금을 낮출 때']}
          rows={types.map((row) => ({ key: row.name, ...row }))}
        />
        <p className="text-hub-muted mt-3 max-w-[42rem] text-sm leading-relaxed">
          일반 공공분양과 민영분양은 집을 사는 것이라 전환이 없어요. 토지임대부는 땅 임대료의
          60%까지 보증금으로 바꿀 수 있어요. 비율은 계약 전에 알려 줘요.
        </p>
      </DetailCard>

      <DetailCard id="when" title="언제 바꿀 수 있을까">
        <p className="mt-2 max-w-[42rem] leading-relaxed">
          기관마다 달라요. 일반주택형 미리내집은 기본 조건으로 계약한 뒤 1년에 한 번 신청할 수
          있어요. 청년안심주택 공공임대도 한 번 바꾸면 1년 동안 다시 바꿀 수 없어요. 민간임대는
          계약한 뒤에는 바꿀 수 없으니 계약 전에 정해야 해요.
        </p>
      </DetailCard>
    </ArticleView>
  );
}
