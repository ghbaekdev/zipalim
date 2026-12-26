import ComparisonTable from '@/widgets/article-notices/ui/ComparisonTable';

import type { HousingArticle } from '@/entities/housing-articles/model/articles';

import DetailCard from '@/shared/ui/DetailCard';

import { sourceUrl } from '../model/articleSources';
import ArticleLink from './ArticleLink';
import ArticleView from './ArticleView';

type Props = { article: HousingArticle; related: HousingArticle[] };

const answer =
  '부모님과 같은 등본에 있는지부터 보세요. 등본이 따로면 부모님 집은 상관없어요. 같은 등본에 있고 부모님이 집을 갖고 있으면 공공임대는 신청할 수 없어요. 분양은 집을 가진 부모님이 60세 이상이면 무주택으로 봐요.';

const toc = [
  { id: 'cases', label: '부모님과 사는 경우' },
  { id: 'members', label: '누구까지 세대구성원일까' },
  { id: 'exceptions', label: '기준이 다른 신청자' },
  { id: 'income', label: '부모님 소득과 자산' },
  { id: 'date', label: '언제의 등본으로 볼까' },
];

const HOMELESS = '무주택';
const OWNER = '유주택';

const cases: { name: string; note?: string; values: [string, string] }[] = [
  {
    name: '부모님과 등본이 따로예요',
    note: '배우자의 등본에도 부모님이 없을 때',
    values: [HOMELESS, HOMELESS],
  },
  { name: '같은 등본이고 부모님도 집이 없어요', values: [HOMELESS, HOMELESS] },
  { name: '같은 등본이고 60세 미만인 부모님이 집이 있어요', values: [OWNER, OWNER] },
  { name: '같은 등본이고 60세 이상인 부모님이 집이 있어요', values: [OWNER, HOMELESS] },
];

const members = [
  { who: '나', rule: '늘 들어가요' },
  { who: '배우자', rule: '등본이 달라도 들어가요' },
  {
    who: '부모님·조부모님, 배우자의 부모님·조부모님',
    rule: '나 또는 따로 사는 배우자와 같은 등본에 있을 때만 들어가요',
  },
  { who: '자녀와 자녀의 배우자', rule: '같은 등본에 있을 때 들어가요' },
  { who: '형제자매', rule: '같은 등본에 있어도 들어가지 않아요' },
];

const exceptions = [
  {
    who: '행복주택 대학생·청년 계층',
    rule: '본인에게만 집이 없으면 돼요. 부모님 집에 살아도 신청할 수 있어요.',
  },
  {
    who: '예비신혼부부',
    rule: '지금 등본이 아니라 결혼해서 꾸릴 세대로 봐요. 결혼한 뒤 부모님과 따로 산다면 부모님 집은 상관없어요.',
  },
  {
    who: '노부모부양 특별공급',
    rule: '분양이지만 60세 이상 예외가 없어요. 모시는 부모님에게 집이 있으면 신청할 수 없어요.',
  },
  {
    who: '생애최초 특별공급',
    rule: '지금뿐 아니라 세대구성원이 예전에 집을 가진 적이 있는지도 봐요. 부모님이 같은 등본에 있으면 공고문을 꼭 확인하세요.',
  },
];

const questions = [
  {
    question: '세대주가 아니어도 신청할 수 있나요?',
    answer:
      '무주택세대구성원이면 세대주가 아니어도 돼요. 다만 노부모부양 특별공급처럼 세대주만 신청할 수 있는 유형이 있어요. 민영분양에서는 생애최초·신생아 특별공급도 세대주여야 하는 공고가 있어요.',
  },
  {
    question: '부모님이 분양권만 갖고 있어도 집이 있는 건가요?',
    answer:
      '네. 분양권과 입주권도 집으로 봐요. 다만 공공임대 공고는 매매가 아니라 상속이나 증여로 받은 분양권은 뺀다고 적고 있어요.',
  },
  {
    question: '부모님 집이 아주 작아도 집이 있는 건가요?',
    answer:
      '세대 전체가 가진 집이 전용 20㎡ 이하 한 채뿐이면 무주택으로 봐요. 두 채 이상이면 집이 있는 것으로 봐요.',
  },
];

const sources = [
  {
    label: '서울시 「주택공급에 관한 규칙」 제53조 증빙자료 안내',
    url: sourceUrl.RULE_53,
  },
  { label: 'LH 서울공릉, 서울양원S1BL 행복주택 공고문 4~11쪽', url: sourceUrl.LH_GONGNEUNG },
  { label: 'SH 제9차 장기전세주택2(미리내집) 공고문 15쪽, 40쪽', url: sourceUrl.SH_JEONSE },
  {
    label: 'LH 수원당수 B-3블록 공공분양주택 공고문 14~18쪽, 22쪽',
    url: sourceUrl.LH_DANGSU,
  },
  { label: '서대문포레스트힐 중앙하이츠 공고문 2~18쪽, 42쪽', url: sourceUrl.SEODAEMUN },
];

export default function HomelessHouseholdArticle({ article, related }: Props) {
  return (
    <ArticleView
      article={article}
      answer={answer}
      toc={toc}
      questions={questions}
      sources={sources}
      related={related}
    >
      <DetailCard id="cases" title="부모님과 사는 경우">
        <p className="mt-2 max-w-[42rem] leading-relaxed">
          무주택세대구성원은 <strong>세대구성원 모두에게 집이 없는 세대</strong>의 한 사람이라는
          뜻이에요. 나와 배우자에게 집이 없다면 부모님에 따라 이렇게 갈려요.
        </p>
        <ComparisonTable
          caption="부모님과 등본이 같은지, 집이 있는지에 따른 판단"
          headings={['우리 집 상황', '공공임대', '분양']}
          rows={cases.map(({ name, ...rest }) => ({ key: name, name, ...rest }))}
        />
        <p className="text-hub-muted mt-3 max-w-[42rem] text-sm leading-relaxed">
          60세 이상 예외는 「주택공급에 관한 규칙」 제53조 제6호예요. 같은 조문이 공공임대에는 이
          예외를 쓰지 않는다고 정하고 있어서 결과가 달라요. 부모님 두 분이 함께 집을 갖고 있으면 두
          분의 나이를 모두 확인하세요.
        </p>
      </DetailCard>

      <DetailCard id="members" title="누구까지 세대구성원일까">
        <p className="mt-2 max-w-[42rem] leading-relaxed">
          같이 사는지가 아니라 <strong>주민등록표등본에 함께 올라 있는지</strong>로 봐요.
        </p>
        <RuleList rules={members} />
      </DetailCard>

      <DetailCard id="exceptions" title="기준이 다른 신청자">
        <RuleList rules={exceptions} />
      </DetailCard>

      <DetailCard id="income" title="부모님 소득과 자산도 더해요">
        <p className="mt-2 max-w-[42rem] leading-relaxed">
          부모님에게 집이 없어도 같은 등본에 있으면 소득과 자산을 함께 볼 수 있어요. 행복주택
          신혼부부 계층과 공공분양 신혼부부 특별공급은 부모님 소득까지 더하고, 가구원 수도 함께
          늘려요. 서울 서대문의 민영분양 공고는 1년 넘게 같은 등본에 있던 부모님만 셌어요. 한도는{' '}
          <ArticleLink slug="income-limits">신혼부부 소득 기준</ArticleLink>에서 볼 수 있어요.
        </p>
      </DetailCard>

      <DetailCard id="date" title="언제의 등본으로 볼까">
        <p className="mt-2 max-w-[42rem] leading-relaxed">
          <strong>입주자 모집공고일</strong>의 등본으로 봐요. 공고가 나온 뒤에 등본을 나누면 늦어요.
          따로 살 계획이라면 공고가 나오기 전에 이사와 전입신고를 마쳐야 해요. 실제로 살지 않으면서
          주소만 옮기면 위장전입으로 처벌받을 수 있고, 적발되면 10년 동안 분양에 당첨될 수 없어요.
        </p>
      </DetailCard>
    </ArticleView>
  );
}

type RuleListProps = { rules: { who: string; rule: string }[] };

function RuleList({ rules }: RuleListProps) {
  return (
    <dl className="divide-hub-canvas mt-2 max-w-[42rem] divide-y">
      {rules.map(({ who, rule }) => (
        <div key={who} className="py-3">
          <dt className="leading-normal font-bold">{who}</dt>
          <dd className="mt-0.5 leading-relaxed">{rule}</dd>
        </div>
      ))}
    </dl>
  );
}
