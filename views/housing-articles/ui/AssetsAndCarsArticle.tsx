import ComparisonTable from '@/widgets/article-notices/ui/ComparisonTable';

import type { HousingArticle } from '@/entities/housing-articles/model/articles';

import DetailCard from '@/shared/ui/DetailCard';

import { sourceUrl } from '../model/articleSources';
import ArticleView from './ArticleView';
import TermList from './TermList';

type Props = { article: HousingArticle; related: HousingArticle[] };

const answer =
  '네, 신청할 수 있어요. 공공임대는 대부분 차 한 대의 값이 4,542만원 이하면 돼요. 산 값이 아니라 지금의 차량기준가액으로 보고, 예금·보증금·부동산까지 더한 총자산 기준도 함께 맞아야 해요. 대학생 계층으로 행복주택에 신청할 때만 차가 없어야 해요.';

const toc = [
  { id: 'types', label: '유형마다 다른 기준' },
  { id: 'applicants', label: '청년과 대학생은 달라요' },
  { id: 'car', label: '차값은 어떻게 볼까' },
  { id: 'assets', label: '총자산은 이렇게 더해요' },
  { id: 'children', label: '아이가 있으면 올라가요' },
];

const types: { name: string; note?: string; values: [string, string] }[] = [
  { name: '행복주택', values: ['총자산 3억 4,500만원', '4,542만원'] },
  { name: '국민임대·통합공공임대', values: ['총자산 3억 4,500만원', '4,542만원'] },
  { name: '영구임대', values: ['총자산 2억 4,500만원', '4,542만원'] },
  { name: '신혼·신생아 매입임대Ⅰ', values: ['총자산 3억 4,500만원', '4,542만원'] },
  {
    name: '신혼·신생아 매입임대Ⅱ',
    note: '일반주택형 미리내집도 같아요',
    values: ['총자산 3억 6,200만원', '따로 없음'],
  },
  { name: 'SH 장기전세·미리내집', values: ['총자산 6억 6,200만원', '4,542만원'] },
  { name: 'GH 장기전세', values: ['총자산 4억 1,700만원', '4,542만원'] },
  { name: '장기안심주택', note: '보증금 지원형', values: ['부동산 2억 1,550만원', '4,542만원'] },
  { name: '청년안심주택 민간임대 일반공급', values: ['기준 없음', '4,542만원'] },
  { name: '공공분양 특별공급', values: ['부동산 2억 1,550만원', '4,542만원'] },
  { name: '지분적립형·토지임대부', values: ['총자산 3억 6,200만원', '따로 없음'] },
  {
    name: '민영분양 신혼부부 특별공급',
    note: '소득이 기준을 넘어 추첨으로 뽑힐 때만 봐요',
    values: ['부동산 3억 3,100만원', '기준 없음'],
  },
];

const applicants: { name: string; note?: string; values: [string, string] }[] = [
  { name: '대학생', values: ['1억 800만원', '차가 없어야 해요'] },
  { name: '청년', values: ['2억 5,100만원', '4,542만원'] },
  { name: '신혼부부·한부모가족', values: ['3억 4,500만원', '4,542만원'] },
];

const carRules = [
  {
    term: '산 값이 아니라 차량기준가액',
    text: '보건복지부 장관이 정한 차량기준가액을 사회보장정보시스템으로 조회해요. 새로 살 때 낸 값과 다를 수 있어요.',
  },
  {
    term: '두 대라면 비싼 차 한 대',
    text: '자동차 기준은 세대가 가진 승용차 가운데 가장 비싼 차로 판단해요. 총자산을 셀 때는 모든 차의 값을 더해요.',
  },
  {
    term: '전기차는 보조금을 빼고',
    text: '저공해자동차는 나라와 지자체에서 받은 구매 보조금을 뺀 금액으로 봐요.',
  },
  {
    term: '빼 주는 차',
    text: '장애인사용 자동차와 상이등급 1~7급 국가유공자의 보철용 차는 세지 않아요.',
  },
];

const example: { name: string; note?: string; values: [string, string] }[] = [
  { name: '지금 사는 집 전세보증금', values: ['2억 5,000만원', '더하기'] },
  { name: '예금과 주식', values: ['5,000만원', '더하기'] },
  { name: '자동차', values: ['2,000만원', '더하기'] },
  { name: '전세대출', values: ['1억원', '빼기'] },
  { name: '총자산', values: ['2억 2,000만원', '3억 4,500만원 이하'] },
];

const children: { name: string; note?: string; values: [string, string] }[] = [
  { name: '해당하는 자녀 없음', values: ['3억 4,500만원', '4,542만원'] },
  { name: '1명', values: ['3억 7,900만원', '4,996만원'] },
  { name: '2명 이상', values: ['4억 1,300만원', '5,451만원'] },
];

const questions = [
  {
    question: '할부가 남은 차는 어떻게 되나요?',
    answer:
      '차량기준가액이 그대로 기준이 돼요. 남은 할부금은 자동차 기준에서 빼 주지 않아요. 총자산에서 빚으로 인정하는지는 돈을 빌린 곳에 따라 달라요.',
  },
  {
    question: '부모님 차도 보나요?',
    answer:
      '세대구성원의 차를 봐요. 신혼부부가 부모님과 같은 등본에 있으면 부모님 차와 자산도 들어갈 수 있어요.',
  },
  {
    question: '언제의 자산으로 보나요?',
    answer:
      '부동산과 자동차는 입주자 모집공고일이 기준이에요. 예금 같은 금융자산은 조사하는 날을 기준으로 봐요.',
  },
  {
    question: '들어간 뒤에 차를 바꿔도 되나요?',
    answer:
      '계약을 다시 할 때도 자동차 기준을 봐요. 기준보다 비싼 차로 바꾸면 계약을 다시 하지 못할 수 있어요.',
  },
];

const sources = [
  { label: 'LH 서울공릉, 서울양원S1BL 행복주택 공고문 6~10쪽', url: sourceUrl.LH_GONGNEUNG },
  { label: 'LH 하남풍산3단지 국민임대 공고문 6~8쪽', url: sourceUrl.LH_HANAM },
  { label: 'LH 제천서부 통합공공임대 공고문 15~16쪽', url: sourceUrl.LH_JECHEON },
  { label: 'LH 괴산증평3 영구임대 공고문 4쪽', url: sourceUrl.LH_GOESAN },
  { label: 'LH 충북 신혼·신생아 매입임대Ⅰ 공고문 2~3쪽', url: sourceUrl.LH_CHUNGBUK_1 },
  { label: 'LH 충북 신혼·신생아 매입임대Ⅱ 공고문 2~3쪽', url: sourceUrl.LH_CHUNGBUK_2 },
  { label: 'SH 제9차 장기전세주택2(미리내집) 공고문 17쪽', url: sourceUrl.SH_JEONSE },
  { label: 'GH 힐스테이트 구리역 장기전세 공고문 3쪽', url: sourceUrl.GH_GURI },
  { label: 'SH 보증금지원형 장기안심주택 공고문 9쪽', url: sourceUrl.SH_ANSIM },
  {
    label: '화랑대역 에이트플레이스 청년안심주택 민간임대 공고문 2~3쪽',
    url: sourceUrl.SOCO_HWARANGDAE,
  },
  { label: 'LH 수원당수 B-3블록 공공분양 공고문 2쪽, 15쪽', url: sourceUrl.LH_DANGSU },
  { label: 'GH 광교 A17블록 지분적립형 공고문 14쪽', url: sourceUrl.GH_GWANGGYO },
  { label: '서대문 민영분양 공고문 15~17쪽', url: sourceUrl.SEODAEMUN },
];

export default function AssetsAndCarsArticle({ article, related }: Props) {
  return (
    <ArticleView
      article={article}
      answer={answer}
      toc={toc}
      questions={questions}
      sources={sources}
      related={related}
    >
      <DetailCard id="types" title="유형마다 다른 기준">
        <p className="mt-2 max-w-[42rem] leading-relaxed">
          자녀가 없는 신혼부부가 신청할 때의 기준이에요. “총자산”은 빚을 뺀 금액이고, “부동산”이라고
          적은 유형은 땅과 건물만 봐요.
        </p>
        <ComparisonTable
          caption="주택 유형별 자산과 자동차 기준"
          headings={['유형', '자산', '자동차 한 대']}
          rows={types.map((row) => ({ key: row.name, ...row }))}
        />
        <p className="text-hub-muted mt-3 max-w-[42rem] text-sm leading-relaxed">
          자동차 기준이 “따로 없음”인 유형도 차값은 총자산에 들어가요. 옛 기준이나 완화한 기준을
          쓰는 공고도 있으니 신청할 공고의 금액을 확인하세요.
        </p>
      </DetailCard>

      <DetailCard id="applicants" title="청년과 대학생은 달라요">
        <p className="mt-2 max-w-[42rem] leading-relaxed">
          같은 행복주택이라도 어떤 계층으로 신청하는지에 따라 기준이 달라요.
        </p>
        <ComparisonTable
          caption="행복주택 계층별 자산과 자동차 기준"
          headings={['행복주택 계층', '총자산', '자동차 한 대']}
          rows={applicants.map((row) => ({ key: row.name, ...row }))}
        />
      </DetailCard>

      <DetailCard id="car" title="차값은 어떻게 볼까">
        <TermList items={carRules} />
      </DetailCard>

      <DetailCard id="assets" title="총자산은 이렇게 더해요">
        <p className="mt-2 max-w-[42rem] leading-relaxed">
          부동산, 자동차, 예금과 주식, 지금 사는 집의 전월세 보증금을 더하고 빚을 빼요. 신혼부부는
          두 사람의 것을 모두 더해요.
        </p>
        <ComparisonTable
          caption="총자산 계산 예시"
          headings={['항목', '금액', '계산']}
          rows={example.map((row) => ({ key: row.name, ...row }))}
        />
        <p className="text-hub-muted mt-3 max-w-[42rem] text-sm leading-relaxed">
          이해를 돕기 위해 만든 예시예요. 이 부부는 행복주택 기준에는 맞고, 영구임대 기준인 2억
          4,500만원에도 들어와요. 마이너스통장과 개인 간의 빚은 인정 범위가 달라서 공고문의
          산정방법을 확인하세요.
        </p>
      </DetailCard>

      <DetailCard id="children" title="아이가 있으면 올라가요">
        <p className="mt-2 max-w-[42rem] leading-relaxed">
          2023년 3월 28일 이후 태어난 아이가 있으면 기준이 올라가요. 태아도 세고, 이런 아이가 있으면
          그전에 태어난 미성년 자녀도 최대 두 명까지 함께 세요.
        </p>
        <ComparisonTable
          caption="자녀 수에 따른 행복주택 신혼부부 기준"
          headings={['자녀 수', '총자산', '자동차 한 대']}
          rows={children.map((row) => ({ key: row.name, ...row }))}
        />
      </DetailCard>
    </ArticleView>
  );
}
