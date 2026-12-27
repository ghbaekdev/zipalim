import ComparisonTable from '@/widgets/article-notices/ui/ComparisonTable';

import type { HousingArticle } from '@/entities/housing-articles/model/articles';

import DetailCard from '@/shared/ui/DetailCard';

import { sourceUrl } from '../model/articleSources';
import ArticleView from './ArticleView';
import TermList from './TermList';

type Props = { article: HousingArticle; related: HousingArticle[] };

const answer =
  '공고일 뒤에 새로 뗀 주민등록표등본과 가족관계증명서, 세대원이 모두 서명한 동의서가 기본이에요. 신혼부부는 혼인관계증명서를 더해요. 인터넷으로 신청하면 보통 뽑힌 뒤에 서류를 내지만, 신청할 때 바로 내야 하는 유형도 있어요. 제출 기한을 넘기면 대부분 탈락이에요.';

const toc = [
  { id: 'when', label: '유형마다 다른 제출 시점' },
  { id: 'common', label: '누구나 준비할 서류' },
  { id: 'extra', label: '청년과 신혼부부가 더 낼 서류' },
  { id: 'mistakes', label: '공고문이 거듭 말하는 주의 사항' },
  { id: 'explain', label: '부적격 통보를 받았다면' },
];

const timings: { name: string; note?: string; values: [string, string] }[] = [
  {
    name: '행복주택',
    values: ['서류를 낼 사람으로 뽑힌 뒤', 'LH는 인터넷·방문·등기우편, SH는 등기우편'],
  },
  {
    name: '국민임대·통합공공임대',
    values: ['서류를 낼 사람으로 뽑힌 뒤', '인터넷 신청자 기준. 현장 신청자는 신청할 때'],
  },
  { name: '영구임대', values: ['신청할 때', '공고에 적힌 시·군청이나 행정복지센터 방문'] },
  { name: 'LH 매입임대', values: ['서류를 낼 사람으로 뽑힌 뒤', 'LH청약플러스'] },
  { name: '장기전세·미리내집', values: ['서류를 낼 사람으로 뽑힌 뒤', 'SH 공고는 등기우편'] },
  { name: '장기안심주택', values: ['신청할 때. 신청자 모두 내요', '등기우편'] },
  { name: '청년안심주택 공공임대', values: ['서류를 낼 사람으로 뽑힌 뒤', '등기우편'] },
  {
    name: '청년안심주택 민간임대',
    values: ['당첨 발표 뒤', '단지마다 달라요. 이메일로 사본을 먼저 받는 곳도 있어요'],
  },
  {
    name: '공공분양·민영분양',
    values: ['당첨 발표 뒤. 예비입주자도 함께', '주택전시관이나 견본주택 방문'],
  },
];

const commons = [
  {
    term: '주민등록표등본',
    text: '“상세”로 떼고 세대구성 사유, 전입일, 세대원 이름과 주민등록번호 13자리가 모두 나오게 해요.',
  },
  {
    term: '주민등록표초본',
    text: '과거 주소가 모두 나오게 떼요. 그 지역에 산 기간을 확인할 때 써요. 해당하는 사람만 내는 공고도 있어요.',
  },
  { term: '가족관계증명서', text: '“상세”로 떼요. 해당하는 사람만 내는 공고도 있어요.' },
  {
    term: '개인정보와 금융정보 제공 동의서',
    text: '공고에 붙은 양식에 세대원이 모두 서명해요. 14세 미만은 보호자가 서명해요. 한 사람이라도 빠지면 접수를 받지 않을 수 있어요.',
  },
  {
    term: '자산 보유 사실확인서',
    text: '전월세 보증금이나 분양권처럼 전산으로 확인되지 않는 자산을 적고, 임대차계약서 같은 증빙을 붙여요.',
  },
];

const extras: { name: string; note?: string; values: [string, string] }[] = [
  { name: '신혼부부', values: ['혼인관계증명서(상세)', '혼인한 날'] },
  {
    name: '예비신혼부부',
    note: '입주 전까지 혼인관계증명서를 내야 해요',
    values: ['신청 확인서, 세대구성 확인서, 예비배우자의 신분증 사본', '결혼해서 꾸릴 세대'],
  },
  {
    name: '배우자와 등본이 따로인 부부',
    values: ['배우자의 주민등록표등본', '배우자와 그 등본에 있는 가족'],
  },
  { name: '임신 중인 부부', values: ['임신진단서', '태아를 자녀 수에 넣기'] },
  { name: '청년(행복주택)', values: ['국민연금 가입증명서, 건강보험자격득실확인서', '일한 기간'] },
  {
    name: '부모님과 등본이 따로인 청년(매입임대)',
    values: ['부모님의 주민등록표등본', '부모님 소득까지 볼 때의 가족'],
  },
  {
    name: '민영분양 특별공급',
    note: '근로자는 재직증명서와 원천징수영수증을 준비하세요',
    values: ['건강보험자격득실확인서와 소득 증빙', '전년도 소득'],
  },
];

const mistakes = [
  {
    term: '공고일보다 먼저 뗀 서류는 안 돼요',
    text: '대부분의 공고가 모집공고일 이후에 발급한 서류만 인정해요. 미리 떼어 두었다면 날짜를 보고 다시 떼세요.',
  },
  {
    term: '주민등록번호 뒷자리를 가리지 마세요',
    text: '온라인 발급은 뒷자리를 가리는 설정이 있어요. 13자리가 모두 보이는지 확인하세요.',
  },
  {
    term: '입력한 내용과 서류가 같아야 해요',
    text: '신청할 때 적은 거주 기간, 자녀 수, 통장 납입 횟수로 먼저 뽑고 서류로 확인해요. 서로 다르면 당첨이 취소될 수 있어요. 통장 횟수는 통장이 아니라 청약홈의 순위확인서로 보세요.',
  },
  {
    term: '부부가 같은 임대주택에 따로 신청하지 마세요',
    text: '한 세대가 한 집만 신청할 수 있어요. LH 임대주택은 중복해서 신청하면 모두 무효예요.',
  },
  {
    term: '마감 뒤에는 고칠 수 없어요',
    text: 'LH는 접수 기간 안에만 내용을 바꿀 수 있어요. 마감 직전에는 접속이 몰릴 수 있으니 하루 이틀 먼저 “청약신청 연습하기”를 해 보세요.',
  },
  {
    term: '연락처가 바뀌면 바로 고치세요',
    text: '서류 제출이나 소명 안내를 받지 못해도 신청자 책임으로 봐요.',
  },
];

const questions = [
  {
    question: '서류를 직접 떼지 않고 낼 수도 있나요?',
    answer:
      'LH는 MyMy서비스로 등본 같은 서류를 한 번에 전자로 받아요. 세대원이 모두 동의해야 하고, 임신진단서처럼 따로 내야 하는 서류도 있어요.',
  },
  {
    question: '휴대폰으로 찍어서 내도 되나요?',
    answer:
      'LH 매입임대는 원본을 촬영한 파일도 받지만, 글자가 잘 안 보여 다시 내는 일이 많다며 스캔을 권해요. PDF나 JPG 같은 정해진 형식이어야 하고 한 개에 3MB까지예요.',
  },
  {
    question: '등기우편은 언제까지 도착해야 하나요?',
    answer:
      'LH 행복주택과 SH 청년안심주택 공공임대는 마감일의 우체국 소인이 찍힌 것까지 인정해요. SH 청년안심주택 공고는 일반우편은 받지 않아요.',
  },
  {
    question: '쉬고 있어서 올해 소득이 없으면요?',
    answer:
      '수원당수 공공분양 공고는 휴직자의 경우 정상적으로 일한 기간의 소득을 봐요. 소득을 조회하는 방법은 유형마다 달라서 공고문의 산정 방법을 확인하세요.',
  },
];

const sources = [
  { label: 'LH 서울공릉, 서울양원S1BL 행복주택 공고문 14~20쪽', url: sourceUrl.LH_GONGNEUNG },
  { label: 'SH 2026년 3차 행복주택 공고문 1쪽, 5쪽, 36쪽', url: sourceUrl.SH_HAPPY },
  { label: 'LH 하남풍산3단지 국민임대 공고문 9쪽, 14~23쪽', url: sourceUrl.LH_HANAM },
  { label: 'LH 제천서부 통합공공임대 공고문 1쪽, 27쪽, 38쪽', url: sourceUrl.LH_JECHEON },
  { label: 'LH 괴산증평3 영구임대 공고문 10~11쪽', url: sourceUrl.LH_GOESAN },
  { label: 'LH 충북 신혼·신생아 매입임대Ⅰ 공고문 3~6쪽', url: sourceUrl.LH_CHUNGBUK_1 },
  { label: 'LH 충북 청년 매입임대 공고문 4쪽', url: sourceUrl.LH_CHUNGBUK_YOUTH },
  { label: 'SH 제9차 장기전세주택2(미리내집) 공고문 1쪽, 28쪽', url: sourceUrl.SH_JEONSE },
  { label: 'SH 보증금지원형 장기안심주택 공고문 5쪽, 22쪽', url: sourceUrl.SH_ANSIM },
  { label: 'SH 2026년 2차 청년안심주택 공공임대 공고문 44쪽', url: sourceUrl.SOCO_PUBLIC },
  { label: '교대역 도무스서초 청년안심주택 민간임대 공고문 6쪽', url: sourceUrl.SOCO_GYODAE },
  { label: 'LH 수원당수 B-3블록 공공분양 공고문 18쪽, 33쪽', url: sourceUrl.LH_DANGSU },
  { label: '서대문 민영분양 공고문 5쪽, 16쪽, 30~34쪽, 39쪽', url: sourceUrl.SEODAEMUN },
];

export default function DocumentsAndMistakesArticle({ article, related }: Props) {
  return (
    <ArticleView
      article={article}
      answer={answer}
      toc={toc}
      questions={questions}
      sources={sources}
      related={related}
    >
      <DetailCard id="when" title="유형마다 다른 제출 시점">
        <p className="mt-2 max-w-[42rem] leading-relaxed">
          신청만 하고 기다리면 안 되는 유형이 있어요. 서류를 언제, 어떻게 내는지부터 확인하세요.
        </p>
        <ComparisonTable
          caption="주택 유형별 서류 제출 시점과 방법"
          headings={['유형', '언제 내나요', '어떻게 내나요']}
          rows={timings.map((row) => ({ key: row.name, ...row }))}
        />
        <p className="text-hub-muted mt-3 max-w-[42rem] text-sm leading-relaxed">
          LH와 SH는 서류를 낼 사람을 실제 뽑을 인원보다 많이 골라요. 서류를 내라는 연락이 당첨은
          아니에요. 2026년 12월에 확인한 공고 기준이에요.
        </p>
      </DetailCard>

      <DetailCard id="common" title="누구나 준비할 서류">
        <TermList items={commons} />
        <p className="text-hub-muted mt-3 max-w-[42rem] text-sm leading-relaxed">
          분양은 여기에 인감증명서나 본인서명사실확인서, 출입국에 관한 사실증명 등이 더 필요해요.
        </p>
      </DetailCard>

      <DetailCard id="extra" title="청년과 신혼부부가 더 낼 서류">
        <ComparisonTable
          caption="신청 자격별로 더 내는 서류"
          headings={['신청 자격', '더 내는 서류', '확인하는 것']}
          rows={extras.map((row) => ({ key: row.name, ...row }))}
        />
        <p className="text-hub-muted mt-3 max-w-[42rem] text-sm leading-relaxed">
          행복주택, 매입임대, 민영분양 공고문의 예시예요. 가점이나 우선순위를 받으려면 청약통장
          순위확인서, 수급자 증명서처럼 그 사실을 보여 주는 서류도 내야 해요.
        </p>
      </DetailCard>

      <DetailCard id="mistakes" title="공고문이 거듭 말하는 주의 사항">
        <TermList items={mistakes} />
      </DetailCard>

      <DetailCard id="explain" title="부적격 통보를 받았다면">
        <p className="mt-2 max-w-[42rem] leading-relaxed">
          끝난 것이 아니에요. 전산 조회가 사실과 다르면 정해진 소명 기간 안에 증명서를 내서 바로잡을
          수 있어요. 제천서부 통합공공임대와 서대문 민영분양 공고는 이 기간을 7일로 적고 있어요.
          기한 안에 내지 않으면 이의가 없는 것으로 보고 당첨에서 빼요.
        </p>
        <p className="mt-2 max-w-[42rem] leading-relaxed">
          분양은 부적격으로 당첨이 취소되면 당첨일부터 일정 기간 다른 분양에 뽑힐 수 없어요. 서대문
          공고 기준으로 수도권은 1년, 수도권 밖은 6개월이에요.
        </p>
      </DetailCard>
    </ArticleView>
  );
}
