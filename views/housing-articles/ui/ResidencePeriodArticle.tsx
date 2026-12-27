import ComparisonTable from '@/widgets/article-notices/ui/ComparisonTable';

import type { HousingArticle } from '@/entities/housing-articles/model/articles';

import DetailCard from '@/shared/ui/DetailCard';

import { sourceUrl } from '../model/articleSources';
import ArticleLink from './ArticleLink';
import ArticleView from './ArticleView';
import TermList from './TermList';

type Props = { article: HousingArticle; related: HousingArticle[] };

const answer =
  '유형과 신청 자격에 따라 달라요. 신혼부부는 행복주택에서 10년, 자녀가 있으면 14년까지 살고, 매입임대Ⅰ은 20년, 국민임대와 통합공공임대는 30년까지 살아요. 한 번에 그 기간을 계약하는 것이 아니라 2년마다 자격을 확인하고 다시 계약해요.';

const toc = [
  { id: 'types', label: '유형마다 다른 최장 기간' },
  { id: 'start', label: '30년은 언제부터 셀까' },
  { id: 'renewal', label: '소득이 오르면 나가야 할까' },
  { id: 'extend', label: '더 오래 살 수 있는 경우' },
];

const types: { name: string; note?: string; values: [string, string] }[] = [
  { name: '행복주택', values: ['10년', '10년, 자녀가 있으면 14년'] },
  {
    name: 'LH 매입임대',
    values: ['10년, 입주한 뒤 결혼하면 20년', 'Ⅰ은 20년. Ⅱ(전세형)는 10년, 자녀가 있으면 14년'],
  },
  {
    name: '통합공공임대',
    note: '30년이 지나도 임대료를 더 내고 살 수 있어요',
    values: ['30년', '30년'],
  },
  { name: '국민임대', note: '단지가 임대를 시작한 날부터 세요', values: ['30년', '30년'] },
  {
    name: '영구임대',
    note: '2년마다 자격은 다시 봐요',
    values: ['공고에 최장 기간 없음', '공고에 최장 기간 없음'],
  },
  { name: 'SH 장기전세', values: ['20년', '20년'] },
  { name: 'GH 장기전세', note: '단지가 임대를 시작한 날부터 세요', values: ['20년', '20년'] },
  { name: '아파트형 미리내집', values: ['신청 대상 아님', '10년, 공고 뒤에 출산하면 20년'] },
  { name: '일반주택형 미리내집', values: ['신청 대상 아님', '10년, 자녀가 있으면 14년'] },
  {
    name: '장기안심주택',
    note: '내가 구한 집의 보증금을 지원해 주는 기간이에요',
    values: ['10년', '10년'],
  },
  { name: '청년안심주택 공공임대', values: ['10년', 'Ⅰ은 20년. Ⅱ는 10년, 자녀가 있으면 14년'] },
  { name: '청년안심주택 민간임대', values: ['10년', '10년'] },
];

const renewals: { name: string; note?: string; values: [string, string] }[] = [
  {
    name: '행복주택',
    values: ['임대료의 110~140%를 내고 재계약', 'SH 공고는 총자산이 넘으면 140%, 차가 넘으면 퇴거'],
  },
  {
    name: '국민임대',
    values: [
      '100~140%를 내고 재계약. 50% 넘게 초과하면 1회만',
      '총자산은 1회만 재계약, 차는 재계약 불가',
    ],
  },
  {
    name: '통합공공임대',
    note: '예비입주자가 있는 단지는 더 올라가요',
    values: ['105~130%를 내고 재계약', '총자산이 넘으면 130%'],
  },
  { name: '영구임대', values: ['자격을 갖춰야 재계약', '재계약 거절'] },
  {
    name: '신혼·신생아 매입임대Ⅰ',
    values: ['더 내고 재계약. 재계약 기준(105%)을 넘으면 1회만', '1회만 재계약하고 80%를 더 냄'],
  },
  { name: '신혼·신생아 매입임대Ⅱ', values: ['더 내고 재계약', '자산 기준을 갖춰야 재계약'] },
  {
    name: 'SH 장기전세·미리내집',
    values: ['보증금의 100~120%로 재계약. 50% 넘게 초과하면 1회만', '재계약할 수 없음'],
  },
];

const extensions = [
  {
    term: '사는 동안 아이가 태어났을 때',
    text: '행복주택, 국민임대, LH 매입임대는 2024년 1월 1일 이후 그 집에 살면서 낳은 아이가 있으면 아이가 성년이 될 때까지 다시 계약할 수 있어요. 집이 없어야 하고, 행복주택과 국민임대는 자동차 기준도 맞아야 해요.',
  },
  {
    term: '청년으로 살다가 결혼했을 때',
    text: '행복주택은 신혼부부 계층으로 바꿔 새로 계약하면 기간을 처음부터 다시 세요. LH 청년 매입임대는 재계약을 5회 더 할 수 있어 최장 20년이 돼요.',
  },
  {
    term: '기다리는 사람이 없을 때',
    text: '행복주택은 기간이 끝나기 2개월 전까지 예비입주자가 없으면 2년 연장할 수 있어요.',
  },
  {
    term: '미리내집에서 아이를 낳았을 때',
    text: '아파트형 미리내집은 공고 뒤에 아이를 낳으면 20년으로 늘고, 재계약할 때 소득과 자산을 보지 않아요.',
  },
];

const questions = [
  {
    question: '혼인한 지 7년이 지나면 행복주택에서 나가야 하나요?',
    answer:
      '아니요. 신혼부부 계층은 재계약할 때 혼인 기간, 자녀 나이, 청약통장을 다시 보지 않아요. 혼인 중이면 돼요.',
  },
  {
    question: '다른 행복주택으로 옮기면 기간을 새로 세나요?',
    answer:
      '같은 계층으로 옮기면 앞에서 산 기간을 더해요. 신혼부부로 6년을 살고 자녀 없이 옮겼다면 남은 기간은 4년이에요.',
  },
  {
    question: '사는 동안 분양에 당첨되면 바로 나가야 하나요?',
    answer:
      'LH 매입임대는 계약한 뒤에 분양권을 얻으면 그 집의 입주일까지 살 수 있다고 적고 있어요. 다른 유형은 공고문의 분양권 규정을 확인하세요.',
  },
  {
    question: '기간이 끝나면 살던 집을 살 수 있나요?',
    answer:
      '이 글에서 다룬 행복주택, 국민임대, 통합공공임대, 장기전세는 살던 사람에게 분양하지 않아요. 아파트형 미리내집은 아이를 둘 이상 낳고 20년을 살면 먼저 살 수 있는 권리를 줘요.',
  },
];

const sources = [
  { label: 'LH 서울공릉, 서울양원S1BL 행복주택 공고문 30~31쪽', url: sourceUrl.LH_GONGNEUNG },
  { label: 'SH 2026년 3차 행복주택 공고문 41~42쪽', url: sourceUrl.SH_HAPPY },
  { label: 'LH 하남풍산3단지 국민임대 공고문 1쪽, 26~28쪽', url: sourceUrl.LH_HANAM },
  { label: 'LH 제천서부 통합공공임대 공고문 38쪽, 46~47쪽', url: sourceUrl.LH_JECHEON },
  { label: 'LH 괴산증평3 영구임대 공고문 13쪽', url: sourceUrl.LH_GOESAN },
  { label: 'LH 충북 신혼·신생아 매입임대Ⅰ 공고문 1쪽, 7쪽', url: sourceUrl.LH_CHUNGBUK_1 },
  { label: 'LH 충북 신혼·신생아 매입임대Ⅱ 공고문 1쪽, 7쪽', url: sourceUrl.LH_CHUNGBUK_2 },
  { label: 'LH 충북 청년 매입임대 공고문 1쪽, 6쪽', url: sourceUrl.LH_CHUNGBUK_YOUTH },
  { label: 'SH 제52차 장기전세주택 공고문 5쪽, 20쪽, 49쪽', url: sourceUrl.SH_JEONSE_52 },
  { label: 'SH 제9차 장기전세주택2(미리내집) 공고문 33쪽, 35쪽', url: sourceUrl.SH_JEONSE },
  { label: 'GH 힐스테이트 구리역 장기전세 공고문 8쪽', url: sourceUrl.GH_GURI },
  { label: 'SH 일반주택형 미리내집 공고문 12쪽', url: sourceUrl.SH_MIRINAE },
  { label: 'SH 보증금지원형 장기안심주택 공고문 4쪽', url: sourceUrl.SH_ANSIM },
  { label: 'SH 2026년 2차 청년안심주택 공공임대 공고문 27~28쪽', url: sourceUrl.SOCO_PUBLIC },
  { label: '교대역 도무스서초 청년안심주택 민간임대 공고문 19쪽', url: sourceUrl.SOCO_GYODAE },
];

export default function ResidencePeriodArticle({ article, related }: Props) {
  return (
    <ArticleView
      article={article}
      answer={answer}
      toc={toc}
      questions={questions}
      sources={sources}
      related={related}
    >
      <DetailCard id="types" title="유형마다 다른 최장 기간">
        <p className="mt-2 max-w-[42rem] leading-relaxed">
          같은 집이라도 청년으로 들어갔는지 신혼부부로 들어갔는지에 따라 기간이 달라요. 자격을 계속
          갖췄을 때의 최장 기간이에요.
        </p>
        <ComparisonTable
          caption="주택 유형별로 살 수 있는 최장 기간"
          headings={['유형', '청년', '신혼부부']}
          rows={types.map((row) => ({ key: row.name, ...row }))}
        />
        <p className="text-hub-muted mt-3 max-w-[42rem] text-sm leading-relaxed">
          공공분양과 민영분양은 집을 사는 것이라 사는 기간에 제한이 없어요. 2026년 12월에 확인한
          공고 기준이에요.
        </p>
      </DetailCard>

      <DetailCard id="start" title="30년은 언제부터 셀까">
        <p className="mt-2 max-w-[42rem] leading-relaxed">
          하남풍산3단지 국민임대 공고는 “단지별 최초 임대개시일로부터 최장 30년”이라고 적고 있어요.
          내가 들어간 날이 아니라 그 단지가 처음 임대를 시작한 날부터 세는 거예요. 그래서 오래된
          단지에 예비입주자로 들어가면 남은 기간이 30년보다 짧아요.
        </p>
        <p className="mt-2 max-w-[42rem] leading-relaxed">
          예를 들어 임대를 시작한 지 18년 된 단지에 들어가면 남은 기간은 12년이에요. GH 장기전세도
          단지의 첫 임대일부터 20년을 세요. SH 장기전세 가운데 서울리츠3호 단지는 임대를 시작한 지
          20년이 되면 재계약을 거절할 수 있으니, 공고문 표에서 “최초 입주 연도”를 보세요.
        </p>
        <p className="text-hub-muted mt-3 max-w-[42rem] text-sm leading-relaxed">
          18년은 이해를 돕기 위해 든 예시예요.
        </p>
      </DetailCard>

      <DetailCard id="renewal" title="소득이 오르면 나가야 할까">
        <p className="mt-2 max-w-[42rem] leading-relaxed">
          바로 나가는 경우보다 임대료를 더 내고 다시 계약하는 경우가 많아요. 집을 사거나 차가
          기준보다 비싸면 다시 계약하지 못하는 유형이 많아요.
        </p>
        <ComparisonTable
          caption="재계약할 때 기준을 넘으면"
          headings={['유형', '소득이 넘으면', '자산이나 차가 넘으면']}
          rows={renewals.map((row) => ({ key: row.name, ...row }))}
        />
        <p className="text-hub-muted mt-3 max-w-[42rem] text-sm leading-relaxed">
          비율은 기준을 얼마나 넘었는지와 몇 번째 재계약인지에 따라 달라요. 표에 있는 유형은 모두
          집을 사면 재계약할 수 없어요. 소득이 오르지 않아도 재계약할 때 법에서 정한 범위 안에서
          임대료가 오를 수 있어요.
        </p>
      </DetailCard>

      <DetailCard id="extend" title="더 오래 살 수 있는 경우">
        <TermList items={extensions} />
        <p className="mt-2 max-w-[42rem] leading-relaxed">
          미리내집의 출산 혜택은{' '}
          <ArticleLink slug="long-term-jeonse">장기전세와 미리내집 비교</ArticleLink>에서 자세히 볼
          수 있어요.
        </p>
      </DetailCard>
    </ArticleView>
  );
}
