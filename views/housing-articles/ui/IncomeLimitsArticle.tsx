import type { IncomeNotice } from '@/widgets/article-notices/lib/pickArticleNotices';
import ComparisonTable from '@/widgets/article-notices/ui/ComparisonTable';

import type { HousingArticle } from '@/entities/housing-articles/model/articles';

import { cn } from '@/shared/lib/cn';
import DetailCard from '@/shared/ui/DetailCard';

import { sourceUrl } from '../model/articleSources';
import ArticleView from './ArticleView';
import NoticesCard, { noticesTocItem } from './NoticesCard';

type Props = {
  article: HousingArticle;
  notices: IncomeNotice[];
  related: HousingArticle[];
};

const answer =
  '부부의 소득을 더해서 봐요. 둘 다 소득이 있으면 한도도 20~70%p 올라가요. 다만 같은 “100%”라도 공고마다 금액이 달라서, 비율이 아니라 공고에 적힌 금액과 견줘야 해요.';

const toc = [
  { id: 'example', label: '계산 예시' },
  { id: 'same-percent', label: '같은 100%, 다른 금액' },
  { id: 'types', label: '유형마다 다른 점' },
  noticesTocItem,
];

/** 아래 금액은 모두 `sources`의 공고문에서 옮겼다. 해가 바뀌면 함께 고친다. */
const examples = [
  { name: '행복주택', limit: '762만원', fits: true },
  { name: '신혼·신생아 매입임대Ⅰ', limit: '586만원', fits: false },
  { name: '신혼·신생아 매입임대Ⅱ(전세형)', limit: '1,231만원', fits: true },
];

const samePercent = [
  {
    name: '청년안심주택 청년 특별공급',
    reason: '2인 가구 금액을 그대로 써요',
    amount: '586만원',
  },
  { name: '행복주택', reason: '2인 가구는 10%p를 더해요', amount: '645만원' },
  {
    name: '민영분양 신혼부부 특별공급',
    reason: '3인 이하를 한 금액으로 봐요',
    amount: '753만원',
  },
];

const types = [
  {
    name: '행복주택',
    note: '100% · 맞벌이 120%에 2인 가구는 10%p를 더해요',
    single: '645만원',
    dual: '762만원',
  },
  {
    name: '신혼·신생아 매입임대Ⅰ',
    note: '70% · 맞벌이 90%에 2인 가구는 10%p를 더해요',
    single: '469만원',
    dual: '586만원',
  },
  {
    name: '신혼·신생아 매입임대Ⅱ(전세형)',
    note: '130% · 맞벌이 200%에 2인 가구는 10%p를 더해요',
    single: '821만원',
    dual: '1,231만원',
  },
  {
    name: '장기전세주택2(미리내집)',
    note: '전용 60㎡ 이하와 초과가 달라요',
    single: '703만~879만원',
    dual: '1,055만~1,173만원',
  },
  {
    name: '공공분양 신혼부부 특별공급',
    note: '우선공급부터 추첨공급까지',
    single: '753만~979만원',
    dual: '904만~1,506만원',
  },
  {
    name: '민영분양 신혼부부 특별공급',
    note: '한도를 넘어도 부동산 기준에 맞으면 추첨공급이 있어요',
    single: '753만~1,054만원',
    dual: '904만~1,205만원',
  },
  {
    name: '통합공공임대 일반공급',
    note: '도시근로자 소득이 아니라 기준 중위소득을 써서 비율을 바로 견줄 수 없어요',
    single: '671만원',
    dual: '797만원',
  },
];

const questions = [
  {
    question: '세전인가요, 세후인가요?',
    answer: '공공임대 공고에는 세전 금액이라고 적혀 있어요. 근로·사업·재산·기타소득을 더해서 봐요.',
  },
  {
    question: '부모님과 함께 살면 부모님 소득도 더하나요?',
    answer:
      '행복주택과 공공분양은 신청자나 배우자와 같은 등본에 있는 부모님 소득도 더해요. 가구원 수도 함께 늘어서 한도가 올라가요. 등본이 따로면 더하지 않아요.',
  },
  {
    question: '태아도 가구원 수에 들어가나요?',
    answer:
      '매입임대Ⅱ와 장기전세주택2 공고에는 태아를 포함한다고 적혀 있어요. 가구원이 늘면 한도도 올라가요.',
  },
  {
    question: '아이가 있으면 기준이 달라지나요?',
    answer:
      '2023년 3월 28일 이후에 낳은 아이가 있으면 행복주택은 한 명일 때 10%, 두 명 이상이면 20%를 더해 줘요. 매입임대Ⅰ·Ⅱ 공고에는 자산 기준만 올려 준다고 적혀 있어요.',
  },
];

const sources = [
  {
    label: '마이홈포털 행복주택 안내(2026년도 적용 소득 기준)',
    url: sourceUrl.MYHOME_HAPPY,
  },
  {
    label: 'LH 서울공릉, 서울양원S1BL 행복주택 공고문 6~12쪽',
    url: sourceUrl.LH_GONGNEUNG,
  },
  {
    label: 'LH 충북지역본부 신혼·신생아 매입임대주택Ⅰ 공고문 2쪽',
    url: sourceUrl.LH_CHUNGBUK_1,
  },
  {
    label: 'LH 충북지역본부 신혼·신생아 매입임대주택Ⅱ(전세형) 공고문 2쪽',
    url: sourceUrl.LH_CHUNGBUK_2,
  },
  {
    label: 'SH 제9차 장기전세주택2(미리내집) 공고문 14~18쪽',
    url: sourceUrl.SH_JEONSE,
  },
  {
    label: 'LH 수원당수 B-3블록 공공분양주택 공고문 17~18쪽',
    url: sourceUrl.LH_DANGSU,
  },
  {
    label: '서대문포레스트힐 중앙하이츠 공고문 16쪽',
    url: sourceUrl.SEODAEMUN,
  },
  {
    label: 'LH 제천서부 통합공공임대주택 공고문 6쪽',
    url: sourceUrl.LH_JECHEON,
  },
  {
    label: '화랑대역 에이트플레이스 청년안심주택 공고문 3쪽',
    url: sourceUrl.SOCO_HWARANGDAE,
  },
];

export default function IncomeLimitsArticle({ article, notices, related }: Props) {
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
        <div className="max-w-[42rem]">
          <p className="mt-2 leading-relaxed">
            본인이 월 320만원, 배우자가 300만원을 벌면 우리 집 소득은 <strong>620만원</strong>
            이에요. 자녀 없는 2인 가구라면 이렇게 갈려요.
          </p>
          <ul className="bg-hub-canvas divide-hub-line mt-4 divide-y rounded-[0.875rem] px-4">
            {examples.map(({ name, limit, fits }) => (
              <li key={name} className="flex items-center justify-between gap-3 py-3">
                <span>
                  <span className="block font-bold">{name}</span>
                  <span className="text-hub-muted text-sm">맞벌이 한도 {limit}</span>
                </span>
                <span
                  className={cn(
                    'shrink-0 font-bold',
                    fits ? 'text-hub-blue-ink' : 'text-hub-muted',
                  )}
                >
                  {fits ? '한도 안' : '한도 초과'}
                </span>
              </li>
            ))}
          </ul>
          <p className="text-hub-muted mt-3 text-sm leading-relaxed">
            소득만 견준 예예요. 자산과 무주택 같은 다른 조건도 맞아야 해요.
          </p>
        </div>
      </DetailCard>

      <DetailCard id="same-percent" title="같은 100%라도 금액이 달라요">
        <div className="max-w-[42rem]">
          <p className="mt-2 leading-relaxed">
            2인 가구의 “도시근로자 소득 100%”가 공고에 따라 세 가지로 나와요.
          </p>
          <dl className="divide-hub-canvas mt-2 divide-y">
            {samePercent.map(({ name, reason, amount }) => (
              <div key={name} className="flex items-baseline justify-between gap-3 py-3">
                <dt>
                  <span className="block font-bold">{name}</span>
                  <span className="text-hub-muted text-sm">{reason}</span>
                </dt>
                <dd className="shrink-0 text-lg font-extrabold tabular-nums">{amount}</dd>
              </div>
            ))}
          </dl>
        </div>
      </DetailCard>

      <DetailCard id="types" title="유형마다 다른 점">
        <p className="text-hub-muted mt-2 text-sm leading-relaxed">
          2인 가구의 월 소득 한도예요. 만원 아래는 버렸고, 단계가 여럿이면 가장 낮은 한도와 높은
          한도를 적었어요.
        </p>
        <ComparisonTable
          caption="주택 유형별 2인 가구 월 소득 한도"
          headings={['유형', '한 사람 소득', '맞벌이']}
          rows={types.map(({ name, note, single, dual }) => ({
            key: name,
            name,
            note,
            values: [single, dual],
          }))}
        />
        <p className="text-hub-muted mt-3 text-sm leading-relaxed">
          청년안심주택(민간임대)은 신혼부부를 받는 일반공급에 소득 기준이 없는 공고가 있어요. 대신
          자동차 가격 같은 다른 기준을 봐요.
        </p>
      </DetailCard>

      <NoticesCard incomes={notices} />
    </ArticleView>
  );
}
