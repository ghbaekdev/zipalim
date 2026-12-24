/** 소리 내어 읽으면 받침으로 끝나는 로마자와 숫자 */
const closedLetters = /[LMNR013678]$/i;

/** 이름 뒤에 받침에 맞는 이/가를 붙인다. 닫는 괄호 같은 끝의 기호는 건너뛰고 판단한다. */
export function withSubjectParticle(name: string) {
  const last = name.replace(/[^\p{L}\p{N}]+$/u, '').slice(-1);
  const closed = /[가-힣]/.test(last)
    ? (last.charCodeAt(0) - '가'.charCodeAt(0)) % 28 > 0
    : closedLetters.test(last);
  return `${name}${closed ? '이' : '가'}`;
}
