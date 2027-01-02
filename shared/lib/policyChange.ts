/**
 * 시행을 앞둔 개인정보처리방침·이용약관의 변경. 방침 13항에 따라 30일 전부터 화면에 알린다.
 * 바뀐 본문을 배포할 때 이 파일과 알림을 함께 지운다.
 */
export const policyChange = {
  /** 알림을 배포하는 날 */
  announcedOn: '2027-01-02',
  effectiveOn: '2027-02-03',
  changes: [
    '로그인하지 않고 저장한 공고의 번호와 저장한 시각을 이용자 브라우저의 쿠키에 90일 동안 담습니다.',
    '로그인하면 그 공고를 계정의 관심 공고로 자동으로 옮기고 쿠키를 지웁니다.',
    '로그인하지 않고 입력한 가구 조건을 공고의 신청 자격뿐 아니라 지원 혜택의 자격과 비교하는 데도 씁니다.',
    '이용약관에서 관심 공고 저장을 로그인하지 않아도 쓸 수 있는 기능으로 바꿉니다.',
  ],
} as const;

/** 방침과 약관에 적는 모양의 시행일 */
export function policyEffectiveLabel() {
  const [year, month, day] = policyChange.effectiveOn.split('-').map(Number);
  return `${year}년 ${month}월 ${day}일`;
}
