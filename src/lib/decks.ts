// 카드 자료를 읽고, 걸음(놓는 차례)과 자리 배치를 정하는 곳.
// 카드 문장은 content/decks.json에만 둡니다. 새 권은 그 파일에 한 덱을 더하면 됩니다.
import raw from '../../content/decks.json';
import q from '../../content/qcards.json';

export type Card = { id: string; n: number; cell: string; mark: string; text: string; trap?: string; eng?: string; pos?: string };
export type CardSet = { id: string; name: string; cards: Card[]; question?: string; theme?: string; guide?: string };
export type Deck = { grade: string; title: string; vol: string; tone: string; sets: Record<string, CardSet> };
export type QCard = { kind: string; front: string[]; back: string };

export const DECKS = raw as unknown as Record<string, Deck>;
export const QCARDS = q as unknown as Record<string, QCard[]>;
export const DECK_IDS = ['cho', 'jung', 'go', 'book'];
export const SET_ORDER = ['baseA', 'baseB', 'prep', 'awha', 'crib'];
export const FACE: Record<string, string> = { baseA: 'samjang', baseB: 'samjang', prep: 'ogong', awha: 'palgye', crib: 'ojeong' };
export const GUIDE_NAME: Record<string, string> = { samjang: '삼장법사', ogong: '손오공', palgye: '저팔계', ojeong: '사오정' };

export function setsOf(deckId: string): CardSet[] {
  const d = DECKS[deckId];
  return SET_ORDER.filter((s) => d.sets[s]).map((s) => d.sets[s]);
}
export const real = (s: CardSet) => s.cards.filter((c) => !c.trap);
export const traps = (s: CardSet) => s.cards.filter((c) => c.trap);

// 걸음: 사용설명서의 첫째~넷째. idx는 그 세트의 온전한 차례에서 몇 번째 카드인지.
export type Step = { id: string; name: string; code: string; idx: number[]; hint?: string; sec?: number; withTraps?: boolean; star?: boolean };
const all = (n: number) => Array.from({ length: n }, (_, i) => i);
export function stepsOf(deckId: string, set: CardSet): Step[] {
  const n = real(set).length;
  if (deckId === 'book') return [{ id: 's4', name: '완성', code: (set.guide || '').trim(), idx: all(n), sec: 90 }];
  switch (set.id) {
    case 'baseA':
      return [
        { id: 's1', name: '첫째', code: '1-2', idx: [0, 1], hint: '왜?' },
        { id: 's2', name: '둘째', code: '1-2-2', idx: [0, 1, 2], hint: '또 다른 까닭은?' },
        { id: 's3', name: '셋째', code: '1-2-3', idx: [0, 1, 3], hint: '정말? 확인할 수 있어?' },
        { id: 's4', name: '넷째', code: '1-2-3-3', idx: [0, 1, 3, 4], hint: '다른 증명도 있어?', sec: 30 },
      ];
    case 'baseB':
      return [
        { id: 's1', name: '첫째', code: '1-2', idx: [0, 1], hint: '왜?' },
        { id: 's2', name: '둘째', code: '1-2-2', idx: [0, 1, 2], hint: '또 다른 까닭은?' },
        { id: 's3', name: '셋째', code: '1-2-3', idx: [0, 1, 3], hint: '정말? 확인할 수 있어?' },
        { id: 's4', name: '넷째', code: '1-2-3-2-3', idx: [0, 1, 3, 2, 4], hint: '그 근거는 무엇으로 확인해?', sec: 30 },
      ];
    case 'prep':
      return [
        { id: 's1', name: '첫째', code: '1-2-3-2-3', idx: [0, 1, 2, 4, 5], hint: '그 근거는 무엇으로 확인해?' },
        { id: 's2', name: '둘째', code: '1-2-3-3-2-3-3', idx: [0, 1, 2, 3, 4, 5, 6], hint: '같은 표시의 3을 두 장씩 놓아요.' },
        { id: 's3', name: '셋째', code: '1-2-3-1', idx: [0, 1, 2, 7], hint: '그래서 다시 한마디로 하면?', sec: 30, star: true },
        { id: 's4', name: '넷째 완성', code: '1-2-3-3-2-3-3-1', idx: all(n), sec: 60, withTraps: true },
      ];
    case 'awha':
      return [
        { id: 's1', name: '첫째', code: '1-2', idx: [0, 1], hint: '왜 해야 해?' },
        { id: 's2', name: '둘째', code: '1-2-2', idx: [0, 1, 2], hint: '어떻게 하면 돼?' },
        { id: 's3', name: '셋째', code: '1-2-2-1', idx: [0, 1, 2, 7], hint: '언제, 무엇부터?', sec: 30, star: true },
        { id: 's4', name: '넷째 완성', code: '1-2-2-2-2-2-2-1', idx: all(n), sec: 60, withTraps: true },
      ];
    default:
      return [
        { id: 's1', name: '첫째', code: '3-1', idx: [0, 3], hint: '무슨 일이 있었어? 어떻게 하자는 거야?' },
        { id: 's2', name: '둘째', code: '3-2-1', idx: [0, 1, 3], hint: '그대로 두면 무엇을 잃어?' },
        { id: 's3', name: '셋째', code: '3-2-1-2', idx: [0, 1, 3, 6], hint: '그러면 무엇을 얻어?', sec: 30, star: true },
        { id: 's4', name: '넷째 완성', code: '3-2-2-1-1-1-2-2-3', idx: all(n), sec: 60, withTraps: true },
      ];
  }
}

// 짜임 보기(짝 맞추기)에서 카드가 놓이는 칸: [가로 칸, 세로 칸]
export function treeOf(deckId: string, set: CardSet): { pos: [number, number][]; fixed: number[] } | null {
  const cs = real(set);
  if (set.id === 'prep') {
    const groups: number[][] = [];
    cs.forEach((c, i) => { if (c.n === 2) groups.push([i]); else if (c.n === 3) groups[groups.length - 1].push(i); });
    const pos: [number, number][] = cs.map(() => [0, 0]);
    const mid = (groups.length - 1) / 2;
    pos[0] = [0, mid];
    groups.forEach((g, r) => g.forEach((i, k) => { pos[i] = [1 + k, r]; }));
    pos[cs.length - 1] = [4, mid];
    return { pos, fixed: cs.map((c, i) => (c.n !== 3 ? i : -1)).filter((i) => i >= 0) };
  }
  if (set.id === 'awha') {
    const pairs = (cs.length - 2) / 2;
    const mid = (pairs - 1) / 2;
    const pos: [number, number][] = cs.map(() => [0, 0]);
    pos[0] = [0, mid];
    for (let p = 0; p < pairs; p++) { pos[1 + p * 2] = [1, p]; pos[2 + p * 2] = [2, p]; }
    pos[cs.length - 1] = [3, mid];
    return { pos, fixed: cs.map((c, i) => (c.cell !== '방법' ? i : -1)).filter((i) => i >= 0) };
  }
  return null;
}

// 꾸러미 잇기: 이야기 차례(크립 → 프렙 → 아하)로 기본형 네 칸씩
export function bundleOf(deckId: string): { set: CardSet; idx: number[] }[] {
  const d = DECKS[deckId];
  if (deckId === 'book' || !d.sets.crib) return [];
  return ['crib', 'prep', 'awha'].map((s) => {
    const set = d.sets[s];
    const star = stepsOf(deckId, set).find((x) => x.star)!;
    return { set, idx: star.idx };
  });
}

// 두 카드가 같은 자리에 놓일 수 있는지: 번호와 칸이 같으면 같은 자리. 짝 표시는 묶음끼리 맞으면 됩니다.
export const slotKey = (c: Card) => `${c.n}|${c.cell}`;
export function judge(expect: Card[], placed: (Card | null)[]): boolean[] {
  const map = new Map<string, string>(); const used = new Set<string>();
  return expect.map((e, i) => {
    const p = placed[i];
    if (!p || p.trap || slotKey(p) !== slotKey(e)) return false;
    if (e.mark === '' || p.mark === '') return e.mark === p.mark;
    if (map.has(e.mark)) return map.get(e.mark) === p.mark;
    if (used.has(p.mark)) return false;
    map.set(e.mark, p.mark); used.add(p.mark); return true;
  });
}

// 따져 묻기에 쓰는 상대 말 카드. 기획안에 실린 네 장만 넣었습니다(스물네 장은 원고가 오면 더합니다).
export const TALK = [
  { who: 'AI', say: '하루에 물을 여덟 잔 마셔야 건강하다고 알려져 있습니다.', gap: '3 유', back: '출처를 알려 줘. 원문에서 내가 확인할게.' },
  { who: '친구', say: '요즘 애들은 다 책을 안 읽어.', gap: '3 유', back: '우리 반에서 세어 보면 몇 명이야?' },
  { who: '선생님', say: '독서 기록장을 쓰면 글쓰기 실력이 늘어요.', gap: '손실과 이익', back: '안 쓰면 무엇을 잃나요?' },
  { who: '면접관', say: '그 관심을 보여 주는 경험이 있나요?', gap: '3 유', back: '이 질문은 3을 확인합니다. 내가 겪고 센 것은?' },
];
export const ASK_CHOICES = ['1 종', '2 인', '3 유', '사실과 생각', '이해와 행동', '손실과 이익'];
