import ComparisonTable from '@/widgets/article-notices/ui/ComparisonTable';

import type { HousingArticle } from '@/entities/housing-articles/model/articles';

import DetailCard from '@/shared/ui/DetailCard';

import { sourceUrl } from '../model/articleSources';
import ArticleLink from './ArticleLink';
import ArticleView from './ArticleView';
import TermList from './TermList';

type Props = { article: HousingArticle; related: HousingArticle[] };

const answer =
  '둘 다 월세 없이 보증금만 내는 서울의 공공임대예요. 장기전세는 혼인과 관계없이 신청하고 20년까지 살아요. 미리내집은 신혼부부만 신청하고 10년까지 살지만, 공고 뒤에 아이를 낳으면 20년으로 늘어나요. 소득 기준은 미리내집이 더 넉넉해요.';

const toc = [
  { id: 'compare', label: '한눈에 비교' },
  { id: 'income', label: '소득 기준' },
  { id: 'deposit', label: '보증금은 얼마일까' },
  { id: 'birth', label: '미리내집에서 아이를 낳으면' },
  { id: 'names', label: '이름이 비슷한 집들' },
  { id: 'choose', label: '무엇을 신청할까' },
];

const comparison: { name: string; note?: string; values: [string, string] }[] = [
  {
    name: '신청하는 사람',
    values: ['서울에 사는 성년 무주택세대구성원', '서울에 사는 혼인 7년 이내 부부와 예비부부'],
  },
  {
    name: '집을 가진 적',
    values: ['지금 집이 없으면 돼요', '부부 모두 최근 5년 동안 집이 없어야 해요'],
  },
  { name: '총자산', values: ['6억 6,200만원', '6억 6,200만원'] },
  { name: '자동차', values: ['4,542만원', '4,542만원'] },
  {
    name: '뽑는 순서',
    values: [
      '소득·거주지·청약통장으로 순위를 나누고, 같으면 배점',
      '서울 거주 기간과 청약통장 납입 횟수 점수. 같으면 추첨',
    ],
  },
  { name: '사는 기간', values: ['최장 20년', '최장 10년. 공고 뒤에 아이를 낳으면 20년'] },
];

const incomes: { name: string; note?: string; values: [string, string] }[] = [
  {
    name: '장기전세 60㎡ 이하',
    note: '매입형 기준. SH가 지은 단지는 410만원 이하가 1·2순위예요',
    values: ['615만원', '821만원'],
  },
  { name: '미리내집 60㎡ 이하', values: ['703만원', '1,055만원'] },
  { name: '두 유형 모두 60㎡ 초과', values: ['879만원', '1,173만원'] },
];

const births: { name: string; note?: string; values: [string, string] }[] = [
  { name: '1명', values: ['20년까지. 재계약할 때 소득·자산을 보지 않음', '먼저 살 권리 없음'] },
  { name: '2명', values: ['1명일 때와 같고, 10년 뒤 넓은 집으로 옮길 수 있음', '시세의 90%'] },
  { name: '3명', values: ['2명일 때와 같음', '시세의 80%'] },
];

const names: { name: string; note?: string; values: [string, string] }[] = [
  {
    name: '아파트형 미리내집',
    note: '장기전세주택2라고도 적어요',
    values: ['보증금만', '10년. 출산하면 20년'],
  },
  {
    name: '일반주택형 미리내집',
    note: '신혼·신생아 매입임대Ⅱ예요',
    values: ['보증금과 월세', '10년. 자녀가 있으면 14년'],
  },
  {
    name: '장기안심주택',
    note: '보증금의 40%, 최대 7,000만원이에요',
    values: ['내가 구한 집의 보증금 일부를 무이자로 지원', '10년'],
  },
  {
    name: '경기도 장기전세',
    note: 'GH와 LH가 공급해요. 구리역 59㎡가 3억 894만원이에요',
    values: ['보증금만', '20년'],
  },
];

const choices = [
  {
    term: '미리내집이 맞는 경우',
    text: '혼인한 지 7년이 지나지 않았고 아이를 계획하고 있을 때예요. 장기전세보다 소득 기준이 높아서 맞벌이도 신청하기 쉬워요.',
  },
  {
    term: '장기전세가 맞는 경우',
    text: '혼인한 지 7년이 지났거나, 최근 5년 안에 집을 판 적이 있을 때예요. 아이 계획과 관계없이 20년까지 살고 싶을 때도 맞아요.',
  },
];

const questions = [
  {
    question: '분양받을 수 있나요?',
    answer:
      '장기전세는 살던 집을 분양하지 않아요. 미리내집은 공고 뒤에 아이를 둘 이상 낳고 20년을 살면 먼저 살 수 있는 권리를 줘요.',
  },
  {
    question: '소득이 늘면 나가야 하나요?',
    answer:
      '제52차 장기전세는 소득이 기준을 넘은 만큼 보증금을 최대 20%까지 올려요. 50%를 넘게 초과하면 한 번만 더 계약할 수 있어요. 경기도 장기전세는 50%를 넘으면 나가야 해요.',
  },
  {
    question: '예비입주자로 뽑히면 얼마나 기다리나요?',
    answer:
      '빈집이 생기면 순번대로 들어가요. 두 공고 모두 순번이 1년 동안만 살아 있어서, 그 안에 연락이 없으면 다시 신청해야 해요.',
  },
];

const sources = [
  { label: 'SH 제52차 장기전세주택 공고문 5~28쪽, 49쪽', url: sourceUrl.SH_JEONSE_52 },
  { label: 'SH 제9차 장기전세주택2(미리내집) 공고문 5~21쪽, 33~35쪽', url: sourceUrl.SH_JEONSE },
  { label: 'SH 일반주택형 미리내집 공고문 5~12쪽', url: sourceUrl.SH_MIRINAE },
  { label: 'SH 보증금지원형 장기안심주택 공고문 3~4쪽', url: sourceUrl.SH_ANSIM },
  { label: 'GH 힐스테이트 구리역 장기전세 공고문 2~8쪽', url: sourceUrl.GH_GURI },
];

export default function LongTermJeonseArticle({ article, related }: Props) {
  return (
    <ArticleView
      article={article}
      answer={answer}
      toc={toc}
      questions={questions}
      sources={sources}
      related={related}
    >
      <DetailCard id="compare" title="한눈에 비교">
        <p className="mt-2 max-w-[42rem] leading-relaxed">
          2026년 12월 21일에 함께 나온 SH 제52차 장기전세와 제9차 미리내집 공고예요.
        </p>
        <ComparisonTable
          caption="장기전세와 미리내집 비교"
          headings={['항목', '장기전세', '미리내집']}
          rows={comparison.map((row) => ({ key: row.name, ...row }))}
        />
      </DetailCard>

      <DetailCard id="income" title="소득 기준">
        <p className="mt-2 max-w-[42rem] leading-relaxed">
          자녀가 없는 2인 가구의 한 달 소득이에요. 미리내집은 소득이 높은 맞벌이도 신청할 수 있어요.
        </p>
        <ComparisonTable
          caption="2인 가구의 월 소득 한도"
          headings={['집의 크기', '한 사람 소득', '맞벌이']}
          rows={incomes.map((row) => ({ key: row.name, ...row }))}
        />
        <p className="text-hub-muted mt-3 max-w-[42rem] text-sm leading-relaxed">
          소득을 더하는 법은 <ArticleLink slug="income-limits">신혼부부 소득 기준</ArticleLink>에서
          설명해요.
        </p>
      </DetailCard>

      <DetailCard id="deposit" title="보증금은 얼마일까">
        <p className="mt-2 max-w-[42rem] leading-relaxed">
          장기전세는 주변 시세의 80% 이하로 공급해요. 이번 미리내집 신규공급은 59㎡가 4억
          8,360만원부터 7억 3,320만원까지예요. 계약할 때 10%, 입주할 때 90%를 내요.
        </p>
        <p className="mt-2 max-w-[42rem] leading-relaxed">
          미리내집은 보증금의 30%를 나갈 때까지 미룰 수 있어요. 미룬 돈에는 이자가 붙고 2026년
          기준으로 연 2.73%예요. 5억원짜리 집이라면 1억 5,000만원을 미루고 매달 약 34만원을 내요.
        </p>
      </DetailCard>

      <DetailCard id="birth" title="미리내집에서 아이를 낳으면">
        <p className="mt-2 max-w-[42rem] leading-relaxed">
          공고일부터 태어난 아이를 세고, 입양은 여기에 들어가지 않아요.
        </p>
        <ComparisonTable
          caption="공고 뒤에 낳은 자녀 수에 따른 지원"
          headings={['낳은 자녀', '사는 기간과 재계약', '20년 뒤에 살 때']}
          rows={births.map((row) => ({ key: row.name, ...row }))}
        />
        <p className="text-hub-muted mt-3 max-w-[42rem] text-sm leading-relaxed">
          재계약할 때도 집은 없어야 해요. 자녀가 모두 네 명 이상인 집은 값을 더 낮춰 줘요. 산 집을
          5년 안에 팔면 시세 차익의 일부를 돌려줘야 해요.
        </p>
      </DetailCard>

      <DetailCard id="names" title="이름이 비슷한 집들">
        <p className="mt-2 max-w-[42rem] leading-relaxed">
          “미리내집”이라는 이름이 붙어도 모두 전세는 아니에요. 공고 제목의 “형”을 보세요.
        </p>
        <ComparisonTable
          caption="이름이 비슷한 전세형 주택 비교"
          headings={['공고 이름', '돈을 내는 방법', '사는 기간']}
          rows={names.map((row) => ({ key: row.name, ...row }))}
        />
      </DetailCard>

      <DetailCard id="choose" title="무엇을 신청할까">
        <TermList items={choices} />
      </DetailCard>
    </ArticleView>
  );
}
