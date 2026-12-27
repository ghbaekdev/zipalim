import ComparisonTable from '@/widgets/article-notices/ui/ComparisonTable';

import type { HousingArticle } from '@/entities/housing-articles/model/articles';

import DetailCard from '@/shared/ui/DetailCard';

import { sourceUrl } from '../model/articleSources';
import ArticleLink from './ArticleLink';
import ArticleView from './ArticleView';

type Props = { article: HousingArticle; related: HousingArticle[] };

const answer =
  '공고문의 단어를 보세요. “무주택자”면 나만 집이 없으면 되고, “무주택세대구성원”이면 같은 등본의 가족까지 모두 집이 없어야 해요. 같은 행복주택이나 매입임대라도 미혼 청년으로 신청하면 나만, 신혼부부로 신청하면 세대 전체를 봐요.';

const toc = [
  { id: 'words', label: '공고문의 두 단어' },
  { id: 'types', label: '청년과 신혼부부 비교' },
  { id: 'couples', label: '신혼부부라면' },
  { id: 'members', label: '누구까지 세대구성원일까' },
  { id: 'parents', label: '부모님과 산다면' },
  { id: 'income', label: '소득은 누구 것을 볼까' },
  { id: 'date', label: '언제의 등본으로 볼까' },
];

const words = [
  {
    who: '무주택자',
    rule: '신청하는 나에게만 집이 없으면 돼요. 부모님이나 다른 세대원에게 집이 있어도 신청할 수 있어요.',
  },
  {
    who: '무주택세대구성원',
    rule: '세대구성원 모두에게 집이 없어야 해요. 한 사람이라도 집이 있으면 나에게 집이 없어도 신청할 수 없어요.',
  },
];

const ONLY_ME = '나만';
const HOUSEHOLD = '세대 전체';

const types: { name: string; note?: string; values: [string, string] }[] = [
  { name: '행복주택', note: '대학생 계층도 청년과 같아요', values: [ONLY_ME, HOUSEHOLD] },
  {
    name: 'LH 매입임대',
    note: '청년 매입임대·기숙사형과 신혼·신생아 매입임대',
    values: [ONLY_ME, HOUSEHOLD],
  },
  { name: '통합공공임대', values: [ONLY_ME, HOUSEHOLD] },
  { name: '국민임대·영구임대', values: [HOUSEHOLD, HOUSEHOLD] },
  { name: '장기전세·미리내집', values: [HOUSEHOLD, HOUSEHOLD] },
  {
    name: '장기안심주택',
    note: '보증금 지원형. 청년 특별공급도 세대 전체를 봐요',
    values: [HOUSEHOLD, HOUSEHOLD],
  },
  {
    name: '청년안심주택 민간임대',
    note: '지금 세대가 아니라 같이 살 사람을 봐요',
    values: ['나와 함께 입주할 사람', '나와 함께 입주할 사람'],
  },
  {
    name: '공공분양',
    note: '지분적립형·토지임대부의 청년 특별공급은 나만 봐요',
    values: [HOUSEHOLD, HOUSEHOLD],
  },
  { name: '민영분양 특별공급', values: [HOUSEHOLD, HOUSEHOLD] },
  {
    name: '민영분양 일반공급',
    note: '세대에 집이 있으면 당첨에 불리해요',
    values: ['집이 있어도 신청 가능', '집이 있어도 신청 가능'],
  },
];

const couples = [
  {
    who: '혼인신고를 한 부부',
    rule: '배우자는 등본이 달라도 늘 같은 세대예요. 배우자에게 집이 있거나, 배우자와 같은 등본에 있는 부모님에게 집이 있어도 걸려요.',
  },
  {
    who: '예비신혼부부',
    rule: '지금 등본이 아니라 결혼해서 꾸릴 세대로 봐요. 두 사람 모두 집이 없고 결혼한 뒤 따로 산다면 지금 함께 사는 부모님의 집은 상관없어요.',
  },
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

const incomes = [
  {
    who: '행복주택 청년',
    rule: '세대원이면 내 소득만 봐요. 내가 세대주이고 다른 세대원이 있으면 세대 전체를 더해요.',
  },
  {
    who: 'LH 청년 매입임대',
    rule: '2순위는 나와 부모님 소득을 더해서 봐요. 따로 살아도 더해요. 3순위는 내 소득만 봐요. 부모님에게 집이 있어도 신청할 수 있지만, 같은 순위끼리 겨룰 때 부모님도 무주택이면 2점을 더 받아요.',
  },
  {
    who: '행복주택 신혼부부, 공공분양 신혼부부 특별공급',
    rule: '세대 전체를 봐요. 같은 등본의 부모님 소득도 더하고, 가구원 수도 함께 늘어요.',
  },
];

const questions = [
  {
    question: '혼자 등본을 쓰는 미혼이면 어떻게 되나요?',
    answer:
      '세대구성원이 나뿐이라 두 단어의 결과가 같아요. 나에게만 집이 없으면 무주택세대구성원이에요.',
  },
  {
    question: '집이 있어도 신청할 수 있는 공고가 있나요?',
    answer:
      '있어요. 남은 집을 채우는 공고는 기준을 풀기도 해요. 군산시 국민임대 선착순 공고는 군산과 붙어 있는 지역에만 집이 없으면 신청할 수 있어요. 공고문에서 “무주택 완화”나 “유주택자도 가능”을 찾아보세요.',
  },
  {
    question: '세대주가 아니어도 신청할 수 있나요?',
    answer:
      '무주택세대구성원이면 세대주가 아니어도 돼요. 노부모부양 특별공급처럼 세대주만 신청할 수 있는 유형이 있어요. 민영분양에서는 생애최초·신생아 특별공급도 세대주여야 하는 공고가 있어요.',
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
  { label: 'LH 서울공릉, 서울양원S1BL 행복주택 공고문 4~11쪽', url: sourceUrl.LH_GONGNEUNG },
  {
    label: 'LH 충북지역본부 청년 매입임대주택 공고문 2쪽',
    url: sourceUrl.LH_CHUNGBUK_YOUTH,
  },
  {
    label: 'LH 충북지역본부 신혼·신생아 매입임대주택Ⅰ 공고문 2쪽',
    url: sourceUrl.LH_CHUNGBUK_1,
  },
  { label: 'LH 제천서부 통합공공임대주택 공고문 1쪽, 12쪽, 23~25쪽', url: sourceUrl.LH_JECHEON },
  { label: 'LH 하남풍산3단지 국민임대 공고문 4~5쪽', url: sourceUrl.LH_HANAM },
  { label: 'SH 제9차 장기전세주택2(미리내집) 공고문 15쪽, 40쪽', url: sourceUrl.SH_JEONSE },
  { label: 'SH 2026년 제2차 장기안심주택 공고문 6쪽', url: sourceUrl.SH_ANSIM },
  {
    label: '화랑대역 에이트플레이스 청년안심주택 공고문 2~4쪽',
    url: sourceUrl.SOCO_HWARANGDAE,
  },
  {
    label: 'LH 수원당수 B-3블록 공공분양주택 공고문 1쪽, 14~18쪽, 22쪽',
    url: sourceUrl.LH_DANGSU,
  },
  {
    label: '서대문포레스트힐 중앙하이츠 공고문 2~18쪽, 24~27쪽, 42쪽',
    url: sourceUrl.SEODAEMUN,
  },
  {
    label: '서울시 「주택공급에 관한 규칙」 제53조 증빙자료 안내',
    url: sourceUrl.RULE_53,
  },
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
      <DetailCard id="words" title="공고문의 두 단어">
        <RuleList rules={words} />
      </DetailCard>

      <DetailCard id="types" title="청년과 신혼부부 비교">
        <p className="mt-2 max-w-[42rem] leading-relaxed">
          집이 없어야 하는 사람이 누구인지 정리했어요. 청년은 결혼하지 않은 사람이에요.
        </p>
        <ComparisonTable
          caption="주택 유형과 신청 자격에 따라 집이 없어야 하는 사람"
          headings={['유형', '미혼 청년', '신혼부부']}
          rows={types.map(({ name, ...rest }) => ({ key: name, name, ...rest }))}
        />
        <p className="text-hub-muted mt-3 max-w-[42rem] text-sm leading-relaxed">
          2026년 12월에 확인한 공고 기준이에요. 같은 유형이라도 공고마다 기준을 풀거나 더할 수
          있으니 신청자격에 적힌 단어를 꼭 확인하세요. 민영분양 일반공급은 투기과열지구와
          청약과열지역에서 집을 두 채 이상 가진 세대라면 1순위로 신청할 수 없어요.
        </p>
      </DetailCard>

      <DetailCard id="couples" title="신혼부부라면">
        <RuleList rules={couples} />
      </DetailCard>

      <DetailCard id="members" title="누구까지 세대구성원일까">
        <p className="mt-2 max-w-[42rem] leading-relaxed">
          “세대 전체”를 보는 공고에서는 같이 사는지가 아니라{' '}
          <strong>주민등록표등본에 함께 올라 있는지</strong>로 봐요.
        </p>
        <RuleList rules={members} />
      </DetailCard>

      <DetailCard id="parents" title="부모님과 산다면">
        <p className="mt-2 max-w-[42rem] leading-relaxed">
          “세대 전체”를 보는 공고에 신청하고, 나와 배우자에게 집이 없을 때예요. “나만” 보는 공고라면
          부모님 집은 상관없어요.
        </p>
        <ComparisonTable
          caption="세대 전체를 보는 공고에서 부모님에 따른 판단"
          headings={['우리 집 상황', '공공임대', '분양']}
          rows={cases.map(({ name, ...rest }) => ({ key: name, name, ...rest }))}
        />
        <p className="text-hub-muted mt-3 max-w-[42rem] text-sm leading-relaxed">
          60세 이상 예외는 「주택공급에 관한 규칙」 제53조 제6호이고, 같은 조문이 공공임대에는 쓰지
          않는다고 정하고 있어요. 분양이라도 노부모부양 특별공급에는 이 예외가 없어요. 생애최초
          특별공급은 세대구성원이 예전에 집을 가진 적이 있는지도 보니 공고문을 꼭 확인하세요.
        </p>
      </DetailCard>

      <DetailCard id="income" title="소득은 누구 것을 볼까">
        <p className="mt-2 max-w-[42rem] leading-relaxed">
          집은 나만 봐도 소득은 부모님 것까지 볼 수 있어요. 집과 소득을 따로 확인하세요.
        </p>
        <RuleList rules={incomes} />
        <p className="mt-2 max-w-[42rem] leading-relaxed">
          신혼부부의 금액은 <ArticleLink slug="income-limits">신혼부부 소득 기준</ArticleLink>에서
          볼 수 있어요.
        </p>
      </DetailCard>

      <DetailCard id="date" title="언제의 등본으로 볼까">
        <p className="mt-2 max-w-[42rem] leading-relaxed">
          대부분 <strong>입주자 모집공고일</strong>의 등본으로 봐요. 공고가 나온 뒤에 등본을 나누면
          늦어요. 실제로 살지 않으면서 주소만 옮기면 위장전입으로 처벌받을 수 있고, 적발되면 10년
          동안 분양에 당첨될 수 없어요.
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
