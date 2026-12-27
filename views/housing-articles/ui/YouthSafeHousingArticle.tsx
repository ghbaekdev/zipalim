import type { CostNotice } from '@/widgets/article-notices/lib/pickArticleNotices';
import ComparisonTable from '@/widgets/article-notices/ui/ComparisonTable';

import type { HousingArticle } from '@/entities/housing-articles/model/articles';

import DetailCard from '@/shared/ui/DetailCard';

import { sourceUrl } from '../model/articleSources';
import ArticleLink from './ArticleLink';
import ArticleView from './ArticleView';
import NoticesCard, { noticesTocItem } from './NoticesCard';
import TermList from './TermList';

type Props = { article: HousingArticle; notices: CostNotice[]; related: HousingArticle[] };

const answer =
  '같은 건물에 있어도 집주인과 월세가 달라요. 공공임대는 SH가 빌려주고 주변 시세의 30~70%라 싸지만 소득과 자산을 봐요. 민간임대는 민간 회사가 빌려주고 더 비싸지만 일반공급은 소득을 보지 않아요. 둘 다 19~39세 무주택 청년과 신혼부부가 신청해요.';

const toc = [
  { id: 'example', label: '같은 건물의 월세 비교' },
  { id: 'compare', label: '한눈에 비교' },
  { id: 'couples', label: '신혼부부의 소득과 자산' },
  { id: 'homeless', label: '집이 없어야 하는 사람' },
  { id: 'check', label: '민간임대는 보증금 보호를 확인하세요' },
  noticesTocItem,
];

const examples: { name: string; note?: string; values: [string, string] }[] = [
  {
    name: '공공임대 청년 18㎡',
    note: '2·3순위. 1순위는 2,715만원에 12만원이에요',
    values: ['4,525만원', '20만원'],
  },
  { name: '민간임대 청년 특별공급 18㎡', values: ['4,800만원', '39만원'] },
  { name: '민간임대 청년 일반공급 18㎡', values: ['5,600만원', '47만원'] },
  {
    name: '공공임대 신혼부부Ⅰ 39㎡',
    note: '소득 50% 이하는 5,415만원에 23만 9,000원이에요',
    values: ['9,025만원', '39만 9,000원'],
  },
  {
    name: '공공임대 신혼부부Ⅱ 39㎡',
    note: '소득 80% 이하는 1억 830만원에 47만 8,000원이에요',
    values: ['1억 2,635만원', '55만 8,000원'],
  },
  { name: '민간임대 청년·신혼부부 일반공급 39㎡', values: ['9,300만원', '78만원'] },
];

const comparison: { name: string; note?: string; values: [string, string] }[] = [
  { name: '빌려주는 곳', values: ['SH와 서울시', '민간 임대사업자'] },
  { name: '신청하는 곳', values: ['SH 인터넷청약', '단지마다 따로 받는 인터넷 신청'] },
  {
    name: '임대료',
    values: ['시세의 30~50%, 신혼부부Ⅱ는 60~70%', '공공임대보다 비싸고 단지마다 달라요'],
  },
  { name: '소득', values: ['모두 봐요', '특별공급만 봐요'] },
  { name: '자동차', values: ['청년은 4,542만원까지', '4,542만원까지'] },
  {
    name: '뽑는 방법',
    values: ['정해진 순위와 배점', '특별공급은 소득·지역 순위 뒤 추첨, 일반공급은 추첨'],
  },
  { name: '사는 기간', values: ['청년 10년, 신혼부부Ⅰ 20년, 신혼부부Ⅱ 10년', '최대 10년'] },
  { name: '예비입주자 기한', values: ['1년', '대부분 6개월'] },
];

const couples: { name: string; note?: string; values: [string, string] }[] = [
  { name: '공공임대 신혼부부Ⅰ', values: ['469만원, 맞벌이 586만원', '3억 4,500만원'] },
  { name: '공공임대 신혼부부Ⅱ', values: ['821만원, 맞벌이는 200%까지', '3억 6,200만원'] },
  {
    name: '민간임대 특별공급',
    note: '신혼부부 물량이 있는 공고만',
    values: ['703만원', '3억 4,500만원'],
  },
  { name: '민간임대 일반공급', values: ['보지 않음', '보지 않음'] },
];

const checks = [
  {
    term: '임대보증금 보증보험',
    text: '임대사업자가 가입해야 해요. 가입했는지, 보증하는 금액이 보증금 전부인지, 언제 끝나는지 공고문에서 확인하세요. 보증료의 25%는 세입자가 내요.',
  },
  {
    term: '계약 직전의 등기부등본',
    text: '보증보험에 가입돼 있어도 가압류 같은 등기가 생긴 뒤에 계약하면 보증받지 못해요. 계약 직전에 다시 떼어 보세요.',
  },
  {
    term: '전입신고와 확정일자',
    text: '이 두 가지를 갖추지 않으면 보증보험이 있어도 보증받지 못할 수 있어요.',
  },
  { term: '보증금 비율', text: '보증금 비율을 골라 계약하고 나면 바꿀 수 없어요.' },
];

const questions = [
  {
    question: '공공임대와 민간임대에 둘 다 신청해도 되나요?',
    answer:
      '공고와 접수하는 곳이 서로 달라요. 각 공고의 중복 신청 규칙을 확인하세요. 한 공고 안에서 두 번 신청하면 모두 무효가 돼요.',
  },
  {
    question: '월세는 계속 오르나요?',
    answer:
      '민간임대는 계약을 갱신할 때 5% 범위에서 올릴 수 있어요. 공공임대도 법령이 정한 범위에서 오를 수 있어요.',
  },
  {
    question: '살다가 결혼하면 나가야 하나요?',
    answer:
      '공공임대 청년은 결혼하면 2년씩 다섯 번 더 계약해 최장 20년까지 살 수 있어요. 도무스서초 공고의 민간임대는 갱신할 때 나이와 혼인 요건을 다시 보지 않아요.',
  },
  {
    question: '나중에 분양받을 수 있나요?',
    answer:
      '아니요. 공공임대는 분양으로 바꾸지 않고, 민간임대도 임대 기간이 끝난 뒤 먼저 살 권리를 주지 않아요.',
  },
];

const sources = [
  {
    label: 'SH 2026년 2차 청년안심주택 공공임대 공고문 5쪽, 17~18쪽, 27~38쪽, 50쪽',
    url: sourceUrl.SOCO_PUBLIC,
  },
  {
    label: '화랑대역 에이트플레이스 청년안심주택 민간임대 공고문 2~3쪽',
    url: sourceUrl.SOCO_HWARANGDAE,
  },
  { label: '교대역 도무스서초 청년안심주택 민간임대 공고문 1~19쪽', url: sourceUrl.SOCO_GYODAE },
  { label: '연신내역 루체스테이션 청년안심주택 민간임대 공고문', url: sourceUrl.SOCO_YEONSINNAE },
];

export default function YouthSafeHousingArticle({ article, notices, related }: Props) {
  return (
    <ArticleView
      article={article}
      answer={answer}
      toc={toc}
      questions={questions}
      sources={sources}
      related={related}
    >
      <DetailCard id="example" title="같은 건물의 월세 비교">
        <p className="mt-2 max-w-[42rem] leading-relaxed">
          화랑대역 에이트플레이스에는 두 가지가 함께 있어요. 공공임대는 2026년 7월, 민간임대는 12월
          공고의 금액이에요.
        </p>
        <ComparisonTable
          caption="에이트플레이스의 유형별 보증금과 월세"
          headings={['신청하는 유형', '보증금', '월세']}
          rows={examples.map((row) => ({ key: row.name, ...row }))}
        />
      </DetailCard>

      <DetailCard id="compare" title="한눈에 비교">
        <ComparisonTable
          caption="청년안심주택 공공임대와 민간임대 비교"
          headings={['항목', '공공임대', '민간임대']}
          rows={comparison.map((row) => ({ key: row.name, ...row }))}
        />
        <p className="text-hub-muted mt-3 max-w-[42rem] text-sm leading-relaxed">
          신혼부부Ⅱ는 자녀가 있으면 14년까지 살 수 있어요. 민간임대의 기간은 교대역 도무스서초 공고
          기준이에요.
        </p>
      </DetailCard>

      <DetailCard id="couples" title="신혼부부의 소득과 자산">
        <p className="mt-2 max-w-[42rem] leading-relaxed">
          2인 가구의 한 달 소득이에요. 공공임대는 혼인한 지 7년 이내인 부부와 예비부부, 6세 이하
          아이가 있는 집이 신청할 수 있어요. 신혼부부Ⅱ는 그 밖의 혼인한 부부도 마지막 순위로 신청할
          수 있어요.
        </p>
        <ComparisonTable
          caption="신혼부부가 신청할 수 있는 소득과 총자산"
          headings={['유형', '2인 가구 월 소득', '총자산']}
          rows={couples.map((row) => ({ key: row.name, ...row }))}
        />
        <p className="text-hub-muted mt-3 max-w-[42rem] text-sm leading-relaxed">
          민간임대는 작은 집이 많아 신혼부부가 신청할 수 있는 물량이 적어요. 공고의 공급 유형에
          “신혼부부”가 있는지 먼저 보세요.
        </p>
      </DetailCard>

      <DetailCard id="homeless" title="집이 없어야 하는 사람">
        <p className="mt-2 max-w-[42rem] leading-relaxed">
          공공임대는 청년이면 나만, 신혼부부면 세대 전체에 집이 없어야 해요. 민간임대는 나와 함께
          입주할 사람 모두에게 집이 없어야 해요. 자세한 차이는{' '}
          <ArticleLink slug="homeless-household">무주택 기준</ArticleLink>에서 설명해요.
        </p>
      </DetailCard>

      <DetailCard id="check" title="민간임대는 보증금 보호를 확인하세요">
        <TermList items={checks} />
      </DetailCard>

      <NoticesCard costs={notices} />
    </ArticleView>
  );
}
