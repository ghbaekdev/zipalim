import ComparisonTable from '@/widgets/article-notices/ui/ComparisonTable';

import type { HousingArticle } from '@/entities/housing-articles/model/articles';

import DetailCard from '@/shared/ui/DetailCard';

import { sourceUrl } from '../model/articleSources';
import ArticleLink from './ArticleLink';
import ArticleView from './ArticleView';
import TermList from './TermList';

type Props = { article: HousingArticle; related: HousingArticle[] };

const answer =
  '영구임대는 수급자처럼 형편이 어려운 가구가 먼저 들어가는 집이라 임대료가 가장 싸요. 국민임대는 소득이 중간보다 낮은 가구가 점수로 경쟁하고, 통합공공임대는 소득 기준이 가장 넉넉한 대신 소득이 높을수록 임대료를 더 내요. 신혼부부는 대개 국민임대와 통합공공임대를 먼저 보면 돼요.';

const toc = [
  { id: 'compare', label: '국민임대와 통합공공임대' },
  { id: 'permanent', label: '영구임대는 누가 들어갈까' },
  { id: 'people', label: '청년과 신혼부부는 어디가 맞을까' },
  { id: 'rent', label: '임대료는 얼마나 다를까' },
  { id: 'relaxed', label: '조건을 낮춘 공고도 있어요' },
];

const compare: { name: string; note?: string; values: [string, string] }[] = [
  {
    name: '부부의 월소득',
    note: '자녀가 없는 2인 가구. 두 사람 소득을 더해요',
    values: ['469만 3,016원 이하', '일반공급 671만 8,867원 이하'],
  },
  {
    name: '맞벌이 부부',
    note: '2인 신혼부부',
    values: ['따로 올려 주지 않음', '일반공급 797만 8,655원 이하'],
  },
  { name: '총자산과 자동차', values: ['3억 4,500만원, 4,542만원', '3억 4,500만원, 4,542만원'] },
  {
    name: '집이 없어야 하는 사람',
    note: '통합공공임대에 청년으로 신청하면 본인만 봐요',
    values: ['세대 전체', '세대 전체'],
  },
  { name: '뽑는 순서', values: ['사는 지역 → 점수 → 추첨', '우선공급은 점수, 일반공급은 추첨'] },
  { name: '임대료', values: ['단지에서 정한 한 가지 금액', '소득에 따라 여섯 단계'] },
  { name: '사는 기간', values: ['단지의 첫 임대일부터 30년', '30년'] },
];

const permanent = [
  {
    term: '1순위',
    text: '생계·의료급여 수급자, 지원대상 한부모가족이 대표적이에요. 국가유공자, 북한이탈주민, 장애인 등은 정해진 소득과 자산 기준도 맞아야 해요.',
  },
  {
    term: '2순위',
    text: '소득이 도시근로자 월평균의 50% 이하인 일반 가구예요. 2인 가구는 60%인 351만 9,762원, 1인 가구는 70%인 266만 9,354원까지예요.',
  },
  {
    term: '자산',
    text: '총자산 2억 4,500만원, 자동차 4,542만원 이하예요. 수급자와 지원대상 한부모가족은 자산 기준을 따로 보지 않아요.',
  },
  { term: '지역', text: '공고일에 그 시·군에 살고 있어야 해요.' },
];

const people: { name: string; note?: string; values: [string, string] }[] = [
  {
    name: '국민임대',
    note: '2인 가구 469만 3,016원 이하',
    values: ['청년 몫이 따로 없음. 1인 가구 343만 2,027원 이하', '점수 3점을 더 받음'],
  },
  {
    name: '통합공공임대',
    note: '혼인 7년 이내이거나 6세 이하 자녀가 있으면 돼요',
    values: ['청년 몫이 따로 있음. 본인만 무주택이면 됨', '신혼부부 몫이 따로 있음'],
  },
  {
    name: '영구임대',
    values: ['2순위 일반으로 신청. 나이 점수가 낮음', '2순위 일반으로 신청. 가점 있음'],
  },
];

const rents: { name: string; note?: string; values: [string, string] }[] = [
  {
    name: '괴산증평3 영구임대, 수급자 등',
    note: '주거전용 26㎡',
    values: ['252만원', '5만 160원'],
  },
  { name: '괴산증평3 영구임대, 일반', note: '같은 집', values: ['858만원', '12만 9,470원'] },
  {
    name: '제천서부 통합공공임대, 소득이 가장 낮은 구간',
    note: '31A형',
    values: ['1,229만 4,000원', '13만 6,990원'],
  },
  {
    name: '제천서부 통합공공임대, 소득이 가장 높은 구간',
    note: '같은 집',
    values: ['3,161만 5,000원', '35만 2,280원'],
  },
  { name: '하남풍산3단지 국민임대', note: '39㎡', values: ['2,568만 8,000원', '21만 9,760원'] },
];

const questions = [
  {
    question: '국민임대 점수는 무엇으로 받나요?',
    answer:
      '하남풍산3단지는 하남시에 산 기간, 청약통장 납입 횟수, 미성년 자녀 수로 점수를 매기고 신혼부부에게 3점을 줘요. 통장은 61회 이상 내면 6점으로 가장 커요.',
  },
  {
    question: '국민임대에 살다가 다른 국민임대로 옮길 수 있나요?',
    answer: '신청할 수 있지만 점수가 깎여요. 최근 1년 안에 계약했다면 5점, 3년 안이면 3점을 빼요.',
  },
  {
    question: '셋 다 신청해도 되나요?',
    answer:
      '유형이 다르면 신청할 수 있어요. 여러 곳의 예비입주자가 됐다면 한 곳에 들어갈 때 나머지 순번은 사라져요.',
  },
  {
    question: '행복주택과는 무엇이 다른가요?',
    answer:
      '행복주택은 대학생, 청년, 신혼부부가 주로 들어가고 신혼부부는 10년, 자녀가 있으면 14년까지 살아요. 국민임대와 통합공공임대는 더 오래 살 수 있어요.',
  },
];

const sources = [
  { label: 'LH 하남풍산3단지 국민임대 공고문 1쪽, 4~11쪽', url: sourceUrl.LH_HANAM },
  { label: 'LH 제천서부 통합공공임대 공고문 5~6쪽, 12~18쪽, 34쪽', url: sourceUrl.LH_JECHEON },
  { label: 'LH 괴산증평3 영구임대 공고문 2~5쪽, 8쪽', url: sourceUrl.LH_GOESAN },
  { label: 'LH 충주시지역 국민임대 자격완화 공고문 7쪽, 11쪽, 16쪽', url: sourceUrl.LH_CHUNGJU },
];

export default function PublicRentalArticle({ article, related }: Props) {
  return (
    <ArticleView
      article={article}
      answer={answer}
      toc={toc}
      questions={questions}
      sources={sources}
      related={related}
    >
      <DetailCard id="compare" title="국민임대와 통합공공임대">
        <p className="mt-2 max-w-[42rem] leading-relaxed">
          국민임대와 통합공공임대를 먼저 비교하고, 영구임대는 아래에서 따로 볼게요.
        </p>
        <ComparisonTable
          caption="국민임대와 통합공공임대 비교"
          headings={['항목', '국민임대', '통합공공임대']}
          rows={compare.map((row) => ({ key: row.name, ...row }))}
        />
        <p className="text-hub-muted mt-3 max-w-[42rem] text-sm leading-relaxed">
          하남풍산3단지 국민임대와 제천서부 통합공공임대 공고 기준이에요. 두 유형은 소득을 견주는
          기준이 달라서 비율 대신 금액으로 적었어요. 국민임대는 전년도 도시근로자 월평균소득,
          통합공공임대는 기준 중위소득을 써요.
        </p>
      </DetailCard>

      <DetailCard id="permanent" title="영구임대는 누가 들어갈까">
        <TermList items={permanent} />
        <p className="mt-2 max-w-[42rem] leading-relaxed">
          신혼부부라는 이유만으로 1순위가 되지는 않아요. 2순위로 신청하면 신혼부부 가점을 받을 수
          있지만, 그 지역에 오래 살았거나 나이가 많을수록 점수가 높아 젊은 부부에게는 불리해요.
        </p>
      </DetailCard>

      <DetailCard id="people" title="청년과 신혼부부는 어디가 맞을까">
        <ComparisonTable
          caption="신청하는 사람에 따라 다른 점"
          headings={['유형', '미혼 청년', '신혼부부']}
          rows={people.map((row) => ({ key: row.name, ...row }))}
        />
        <p className="text-hub-muted mt-3 max-w-[42rem] text-sm leading-relaxed">
          통합공공임대 일반공급은 1인 가구가 435만 9,205원까지예요. 2023년 3월 28일 이후 태어난
          아이가 있으면 세 유형 모두 소득과 자산 기준이 올라가요.
        </p>
      </DetailCard>

      <DetailCard id="rent" title="임대료는 얼마나 다를까">
        <ComparisonTable
          caption="공고문에 적힌 보증금과 월세"
          headings={['단지', '보증금', '월세']}
          rows={rents.map((row) => ({ key: row.name, ...row }))}
        />
        <p className="text-hub-muted mt-3 max-w-[42rem] text-sm leading-relaxed">
          지역과 크기가 달라서 유형끼리 그대로 견주기는 어려워요. 같은 집이라도 누가 들어가는지에
          따라 금액이 달라지는 점을 보세요.
        </p>
      </DetailCard>

      <DetailCard id="relaxed" title="조건을 낮춘 공고도 있어요">
        <p className="mt-2 max-w-[42rem] leading-relaxed">
          빈집이 많은 단지는 이름에 “입주자격 완화”를 붙여 기준을 낮춰요. 2026년 12월 충주 국민임대
          공고는 소득과 총자산을 보지 않고 온 순서대로 집을 고르게 했어요. 대신 자동차 기준은
          그대로이고, 세 번째 재계약부터는 소득과 자산을 다시 봐요.
        </p>
        <p className="mt-2 max-w-[42rem] leading-relaxed">
          사는 기간과 재계약 조건은{' '}
          <ArticleLink slug="residence-period">공공임대 거주 기간</ArticleLink>에서 이어서 볼 수
          있어요.
        </p>
      </DetailCard>
    </ArticleView>
  );
}
