import ComparisonTable from '@/widgets/article-notices/ui/ComparisonTable';

import type { HousingArticle } from '@/entities/housing-articles/model/articles';

import DetailCard from '@/shared/ui/DetailCard';

import { sourceUrl } from '../model/articleSources';
import ArticleLink from './ArticleLink';
import ArticleView from './ArticleView';
import TermList from './TermList';

type Props = { article: HousingArticle; related: HousingArticle[] };

const answer =
  '집값을 나누어 내는 방법이 달라요. 일반 공공분양은 입주할 때까지 집값을 모두 내고 온전히 내 집이 돼요. 지분적립형은 25%만 먼저 사고 20년에 걸쳐 나머지를 사요. 토지임대부는 건물만 사고 땅은 매달 빌려 써요. 처음 드는 돈이 적을수록 팔 때의 제한이 커요.';

const toc = [
  { id: 'money', label: '처음 내는 돈과 매달 내는 돈' },
  { id: 'share', label: '지분적립형은 이렇게 사요' },
  { id: 'land', label: '토지임대부는 땅을 빌려요' },
  { id: 'sell', label: '팔 때의 차이' },
  { id: 'who', label: '신청 자격도 조금 달라요' },
];

const costs: { name: string; note?: string; values: [string, string] }[] = [
  {
    name: '일반 공공분양',
    note: '수원당수 B-3블록 59A 5층',
    values: ['집값 전부 4억 9,796만원', '없음'],
  },
  {
    name: '지분적립형',
    note: '광교 A17블록 59A 5~9층. 집값은 6억 7,750만원',
    values: ['집값의 25%인 1억 6,938만원과 보증금 3억 3,000만원', '5년마다 지분을 더 사요'],
  },
  {
    name: '토지임대부',
    note: '고덕강일 3단지 59㎡',
    values: ['건물값 3억 4,880만~3억 9,050만원', '땅 임대료 월 51만 1,500원'],
  },
];

const shares: { name: string; note?: string; values: [string, string] }[] = [
  { name: '보증금을 모두 내면', values: ['4억 9,938만원', '없음'] },
  { name: '보증금의 80%를 월세로 바꾸면', values: ['2억 3,538만원', '77만원'] },
];

const limits: { name: string; note?: string; values: [string, string] }[] = [
  { name: '일반 공공분양 (수원당수)', values: ['3년', '공고에 없음'] },
  { name: '지분적립형 (광교)', values: ['10년', '5년'] },
  { name: '토지임대부 (고덕강일)', values: ['10년', '5년'] },
];

const sales = [
  {
    term: '지분적립형',
    text: '10년이 지나도 내 지분만 팔 수는 없어요. 공공사업자의 동의를 받아 집 전체를 팔고, 오른 값은 그때의 지분 비율로 나눠요.',
  },
  {
    term: '토지임대부',
    text: '거주의무나 전매제한 기간에 집을 넘겨야 하면 SH에 사 달라고 신청해요. SH는 분양가와 살았던 기간 등을 따져 정해진 금액을 줘요.',
  },
];

const conditions: { name: string; note?: string; values: [string, string] }[] = [
  { name: '자산', values: ['부동산 2억 1,550만원과 자동차 4,542만원', '총자산 3억 6,200만원'] },
  {
    name: '소득 (3인 이하 가구)',
    values: ['월 979만원, 맞벌이는 추첨에서 1,506만원', '월 979만원, 맞벌이는 추첨에서 1,506만원'],
  },
  { name: '일반공급의 소득·자산', values: ['60㎡ 이하만 봐요', '크기와 관계없이 봐요'] },
  { name: '미혼 청년 특별공급', values: ['확인한 공고에 없음', '있음. 본인만 무주택이면 돼요'] },
];

const questions = [
  {
    question: '당첨되고 계약하지 않으면 어떻게 되나요?',
    answer:
      '계약하지 않아도 당첨자로 기록돼요. 청약통장을 다시 쓸 수 없고, 세 공고 모두 10년 동안 재당첨이 제한돼요.',
  },
  {
    question: '지분적립형에서 다음 지분을 살 돈이 없으면요?',
    answer:
      '나중으로 미룰 수 없어요. 돈을 오래 내지 않으면 계약이 해제될 수 있고, 이미 산 지분은 위약금을 떼고 돌려줘야 해요.',
  },
  {
    question: '토지임대부도 대출이 되나요?',
    answer:
      '고덕강일 3단지 공고는 전용 모기지 대출을 지원할 예정이라고 적고 있어요. 최대 5억원, 집값의 80%까지이고 심사를 거쳐야 해요.',
  },
];

const sources = [
  { label: 'LH 수원당수 B-3블록 공공분양 공고문 1~5쪽, 15쪽', url: sourceUrl.LH_DANGSU },
  { label: 'GH 광교 A17블록 지분적립형 공고문 1~8쪽, 14쪽', url: sourceUrl.GH_GWANGGYO },
  {
    label: 'SH 고덕강일 3단지 토지임대부 공고문 44~52쪽, 87~89쪽, 107쪽',
    url: sourceUrl.SH_GODEOK,
  },
];

export default function PublicSaleArticle({ article, related }: Props) {
  return (
    <ArticleView
      article={article}
      answer={answer}
      toc={toc}
      questions={questions}
      sources={sources}
      related={related}
    >
      <DetailCard id="money" title="처음 내는 돈과 매달 내는 돈">
        <p className="mt-2 max-w-[42rem] leading-relaxed">
          실제 공고의 59㎡ 집이에요. 지역이 달라 어느 쪽이 싼지 견줄 수는 없고, 돈을 내는 방법만
          비교해 보세요.
        </p>
        <ComparisonTable
          caption="공공분양 유형별로 내는 돈"
          headings={['유형', '입주할 때까지', '입주한 뒤']}
          rows={costs.map((row) => ({ key: row.name, ...row }))}
        />
        <p className="text-hub-muted mt-3 max-w-[42rem] text-sm leading-relaxed">
          발코니 확장비와 세금은 빠져 있어요. 입주 전에 내는 돈은 대출로 마련할 수도 있어요.
        </p>
      </DetailCard>

      <DetailCard id="share" title="지분적립형은 이렇게 사요">
        <p className="mt-2 max-w-[42rem] leading-relaxed">
          입주할 때 25%, 그 뒤 5년마다 20%, 20%, 20%, 15%를 사서 20년 뒤에 100%가 돼요. 값은 처음
          정한 집값에 정기예금 이자를 더해 계산해요. 주변 집값이 올라도 그만큼 비싸지지 않아요.
        </p>
        <ComparisonTable
          caption="광교 지분적립형 59㎡의 처음 내는 돈"
          headings={['고르는 방법', '입주할 때까지', '매달']}
          rows={shares.map((row) => ({ key: row.name, ...row }))}
        />
        <p className="text-hub-muted mt-3 max-w-[42rem] text-sm leading-relaxed">
          아직 사지 않은 공공 지분을 쓰는 값으로 보증금을 내요. 지분을 더 살 때마다 보증금이 줄어
          돌려받아요. 지분을 사는 때와 비율은 정해져 있어서 미루거나 앞당길 수 없어요.
        </p>
      </DetailCard>

      <DetailCard id="land" title="토지임대부는 땅을 빌려요">
        <p className="mt-2 max-w-[42rem] leading-relaxed">
          건물은 내 것이고 땅은 SH의 것이에요. 고덕강일 3단지의 땅 임대료는 49㎡가 월 42만 6,000원,
          59㎡가 월 51만 1,500원이에요. 임대료의 60%까지 보증금으로 바꿀 수 있어요.
        </p>
        <p className="mt-2 max-w-[42rem] leading-relaxed">
          땅을 빌리는 기간은 40년 이내예요. 소유자의 75% 이상이 원하면 40년 안에서 다시 늘릴 수
          있어요. 집을 물려주거나 팔면 땅을 빌리는 계약도 함께 넘어가요.
        </p>
      </DetailCard>

      <DetailCard id="sell" title="팔 때의 차이">
        <ComparisonTable
          caption="공공분양 유형별 전매제한과 거주의무"
          headings={['공고', '팔 수 없는 기간', '직접 살아야 하는 기간']}
          rows={limits.map((row) => ({ key: row.name, ...row }))}
        />
        <TermList items={sales} />
        <p className="text-hub-muted mt-3 max-w-[42rem] text-sm leading-relaxed">
          같은 유형도 지역에 따라 기간이 달라요. 예를 들어 광교의 일반 공공분양 84㎡는 거주의무가
          5년이에요.
        </p>
      </DetailCard>

      <DetailCard id="who" title="신청 자격도 조금 달라요">
        <ComparisonTable
          caption="공공분양 유형별 신혼부부 특별공급 기준"
          headings={['항목', '일반 공공분양', '지분적립형·토지임대부']}
          rows={conditions.map((row) => ({ key: row.name, ...row }))}
        />
        <p className="text-hub-muted mt-3 max-w-[42rem] text-sm leading-relaxed">
          특별공급의 종류와 뽑는 순서는{' '}
          <ArticleLink slug="special-supply">신혼부부·생애최초 특별공급</ArticleLink>에서 설명해요.
        </p>
      </DetailCard>
    </ArticleView>
  );
}
