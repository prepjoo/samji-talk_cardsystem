// 이용권 코드와 카드 상자 코드. 코드는 Vercel의 비밀 값에만 둡니다(저장소에 적지 않음).
// PASS_CODES: 쉼표로 나눈 이용권 코드. DECK_CODES: "cho:코드,jung:코드,go:코드,book:코드" 꼴.
const norm = (s: string) => s.trim().toUpperCase().replace(/\s+/g, '');
const list = (v?: string) => (v || '').split(',').map(norm).filter(Boolean);
export const isOpen = () => !process.env.PASS_CODES && !process.env.DECK_CODES;
export function checkCode(code: string): { all?: boolean; deck?: string } | null {
  const c = norm(code); if (!c) return null;
  if (list(process.env.PASS_CODES).includes(c)) return { all: true };
  for (const pair of list(process.env.DECK_CODES)) { const [deck, k] = pair.split(':'); if (k === c) return { deck: deck.toLowerCase() }; }
  return null;
}
