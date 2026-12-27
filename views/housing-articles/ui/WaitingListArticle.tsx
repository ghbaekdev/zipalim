import ComparisonTable from '@/widgets/article-notices/ui/ComparisonTable';

import type { HousingArticle } from '@/entities/housing-articles/model/articles';

import DetailCard from '@/shared/ui/DetailCard';

import { sourceUrl } from '../model/articleSources';
import ArticleView from './ArticleView';
import TermList from './TermList';

type Props = { article: HousingArticle; related: HousingArticle[] };

const answer =
  '정해진 날은 없어요. 예비입주자는 빈집이 생기면 순번대로 계약하는 사람이라, 앞사람 수와 이사 나가는 집 수에 따라 달라져요. LH 행복주택 공고는 순번에 따라 1년 넘게 걸릴 수 있다고 적고 있어요. 순번이 사라지는 기한이 있는 공고도 있으니 먼저 확인하세요.';

const toc = [
  { id: 'number', label: '내 순번 읽는 법' },
  { id: 'types', label: '유형마다 다른 순번 기한' },
  { id: 'todo', label: '기다리는 동안 할 일' },
  { id: 'others', label: '다른 공고에 또 신청해도 될까' },
];

const complexes: { name: string; note?: string; values: [string, string] }[] = [
  { name: '서울공릉 행복주택 신혼부부 36㎡', note: '모두 10집', values: ['0명', '12명'] },
  { name: '서울공릉 행복주택 대학생·청년 16㎡', note: '모두 35집', values: ['5명', '11명'] },
  { name: '하남풍산3단지 국민임대 39㎡', note: '모두 86집', values: ['5명', '20명'] },
];

const types: { name: string; note?: string; values: [string, string] }[] = [
  {
    name: 'LH 행복주택',
    values: ['공고에 끝나는 날이 없음', '2년이 지나 연락이 오면 서류를 다시 내요'],
  },
  { name: 'SH 행복주택', values: ['정해진 기한 없음', '2년이 지나면 자격을 다시 볼 수 있어요'] },
  {
    name: '국민임대·통합공공임대',
    values: ['공고에 끝나는 날이 없음', '확인한 LH 공고 기준이에요'],
  },
  { name: 'LH 매입임대', values: ['60일 또는 6개월', '순번 발표일'] },
  { name: 'SH 장기전세·미리내집', values: ['1년', '당첨자 발표일'] },
  { name: '청년안심주택 공공임대', values: ['1년', '당첨자 발표일'] },
  {
    name: '청년안심주택 민간임대',
    values: ['대부분 6개월', '공고마다 달라요. 3개월인 곳도 있어요'],
  },
  { name: '공공분양·민영분양', values: ['180일', '처음 공급계약을 맺은 날'] },
];

const todos = [
  {
    term: '주소와 전화번호를 바로 고치기',
    text: 'LH는 계약 안내를 등기우편으로 보내요. 이사하고 알리지 않아 우편을 받지 못하면 계약 기회와 자격을 잃을 수 있어요.',
  },
  {
    term: '순번 확인하기',
    text: 'LH는 청약플러스의 고객서비스에서 예비입주자 순위를 볼 수 있어요. 앞사람이 계약하거나 포기하면 순번이 바뀌어요.',
  },
  {
    term: '자격 지키기',
    text: '기다리는 동안 집을 사면 안 돼요. 분양권과 입주권도 집으로 봐요. 소득과 자산을 다시 확인하기도 해요.',
  },
  {
    term: '보증금 준비하기',
    text: '계약할 때의 임대조건을 적용해요. 행복주택은 해마다 금액을 새로 정하니 공고문보다 올라 있을 수 있어요.',
  },
];

const questions = [
  {
    question: '모집 인원이 많으면 빨리 들어가나요?',
    answer:
      '꼭 그렇지는 않아요. 모집 예비자 수는 앞으로 나올 빈집을 내다보고 줄을 세우는 인원이에요. 지금 비어 있는 집 수가 아니에요.',
  },
  {
    question: '순번이 왔는데 계약하지 않으면요?',
    answer:
      '그 순번은 없어진다고 생각하세요. LH 매입임대 공고는 순번이 왔을 때 계약을 포기하면 예비입주자 지위가 사라진다고 적고 있어요.',
  },
  {
    question: '동이나 층을 고를 수 있나요?',
    answer:
      '아파트형 공공임대는 비는 집을 순번대로 배정해서 고르기 어려워요. LH 매입임대는 순번대로 남은 집 가운데 골라 계약하기도 해요.',
  },
  {
    question: '계약하고 들어가지 않으면요?',
    answer: 'LH 행복주택과 국민임대는 계약한 뒤 입주하지 않으면 위약금을 내야 해요.',
  },
];

const sources = [
  { label: 'LH 서울공릉, 서울양원S1BL 행복주택 공고문 1~4쪽, 25쪽', url: sourceUrl.LH_GONGNEUNG },
  { label: 'LH 하남풍산3단지 국민임대 공고문 3쪽, 24쪽', url: sourceUrl.LH_HANAM },
  { label: 'LH 제천서부 통합공공임대 공고문 1쪽, 36쪽', url: sourceUrl.LH_JECHEON },
  { label: 'LH 충북 신혼·신생아 매입임대Ⅰ 공고문 1쪽', url: sourceUrl.LH_CHUNGBUK_1 },
  { label: 'LH 부산 기숙사형 청년주택 공고문 1쪽', url: sourceUrl.LH_BUSAN_DORM },
  { label: 'SH 2026년 3차 행복주택 공고문 8쪽', url: sourceUrl.SH_HAPPY },
  { label: 'SH 제52차 장기전세주택 공고문 14쪽', url: sourceUrl.SH_JEONSE_52 },
  { label: 'SH 제9차 장기전세주택2(미리내집) 공고문 12~13쪽', url: sourceUrl.SH_JEONSE },
  { label: 'SH 2026년 2차 청년안심주택 공공임대 공고문 50쪽', url: sourceUrl.SOCO_PUBLIC },
  { label: '교대역 도무스서초 청년안심주택 민간임대 공고문 11쪽', url: sourceUrl.SOCO_GYODAE },
  { label: 'LH 수원당수 B-3블록 공공분양 공고문 31쪽', url: sourceUrl.LH_DANGSU },
  { label: '서대문 민영분양 공고문 3쪽', url: sourceUrl.SEODAEMUN },
];

export default function WaitingListArticle({ article, related }: Props) {
  return (
    <ArticleView
      article={article}
      answer={answer}
      toc={toc}
      questions={questions}
      sources={sources}
      related={related}
    >
      <DetailCard id="number" title="내 순번 읽는 법">
        <p className="mt-2 max-w-[42rem] leading-relaxed">
          공고문의 표에서 “현재 예비자 수”와 “모집 예비자 수”를 함께 보세요. 새로 뽑힌 사람은 이미
          기다리는 사람 뒤에 서요.
        </p>
        <ComparisonTable
          caption="공고문에 적힌 대기자와 모집 인원"
          headings={['단지', '지금 기다리는 사람', '이번에 뽑는 사람']}
          rows={complexes.map((row) => ({ key: row.name, ...row }))}
        />
        <p className="text-hub-muted mt-3 max-w-[42rem] text-sm leading-relaxed">
          하남풍산3단지에서 3번으로 뽑혔다면 앞에 7명이 있는 셈이에요. 모두 86집인 단지라, 이사
          나가는 집이 여덟 번 나와야 차례가 와요. 앞사람이 포기하면 더 빨라져요.
        </p>
      </DetailCard>

      <DetailCard id="types" title="유형마다 다른 순번 기한">
        <p className="mt-2 max-w-[42rem] leading-relaxed">
          기다리는 동안 순번이 살아 있는 기간이에요. 기한이 지나면 뽑힌 사실이 없어지고 새 공고에
          다시 신청해야 해요.
        </p>
        <ComparisonTable
          caption="주택 유형별 예비입주자 순번 기한"
          headings={['유형', '순번이 살아 있는 기간', '기준일과 알아둘 점']}
          rows={types.map((row) => ({ key: row.name, ...row }))}
        />
        <p className="text-hub-muted mt-3 max-w-[42rem] text-sm leading-relaxed">
          장기안심주택은 살 집을 직접 찾는 제도라 빈집을 기다리는 순번이 없어요. 2026년 12월에
          확인한 공고 기준이에요.
        </p>
      </DetailCard>

      <DetailCard id="todo" title="기다리는 동안 할 일">
        <TermList items={todos} />
      </DetailCard>

      <DetailCard id="others" title="다른 공고에 또 신청해도 될까">
        <p className="mt-2 max-w-[42rem] leading-relaxed">
          신청은 할 수 있어요. 다만 같은 유형에서 또 예비입주자로 뽑히면 먼저 받은 순번이 자동으로
          사라져요. 행복주택 두 곳의 순번을 함께 가질 수는 없어요. 먼저 받은 순번이 앞쪽이라면 새로
          신청하기 전에 따져 보세요.
        </p>
        <p className="mt-2 max-w-[42rem] leading-relaxed">
          행복주택과 국민임대처럼 유형이 다르면 함께 기다릴 수 있어요. 그중 한 곳에 입주하면
          국민·영구·행복·통합공공임대의 나머지 순번은 모두 빠져요. LH와 SH처럼 기관이 달라도
          마찬가지예요.
        </p>
      </DetailCard>
    </ArticleView>
  );
}
