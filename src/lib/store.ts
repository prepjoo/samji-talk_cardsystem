// 기기에만 남기는 기록. 가입이 없으므로 서버에는 아무것도 저장하지 않습니다.
const K = { pass: 'sjc:pass', log: 'sjc:log', mine: 'sjc:mine', done: 'sjc:done' };
function get<T>(k: string, d: T): T {
  try { const v = localStorage.getItem(k); return v ? (JSON.parse(v) as T) : d; } catch { return d; }
}
function set(k: string, v: unknown) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* 저장이 막힌 기기 */ } }

export type Pass = { all?: boolean; decks?: string[]; open?: boolean; code?: string };
export const loadPass = () => get<Pass>(K.pass, {});
export const savePass = (p: Pass) => set(K.pass, p);
export function canUse(p: Pass, deck: string, setId: string) {
  if (p.open || p.all) return true;
  if (deck !== 'book' && setId.startsWith('base')) return true;
  return !!p.decks?.includes(deck);
}
export const hasPass = (p: Pass) => !!(p.open || p.all);

export type Log = { at: string; deck: string; what: string };
export const loadLog = () => get<Log[]>(K.log, []);
export function addLog(deck: string, what: string) {
  const l = loadLog(); l.unshift({ at: new Date().toISOString(), deck, what }); set(K.log, l.slice(0, 300));
}
export const loadDone = () => get<Record<string, string>>(K.done, {});
export function markDone(key: string) { const d = loadDone(); d[key] = new Date().toISOString(); set(K.done, d); }

// 내 3으로 바꾼 카드: 카드 번호 → 내 문장
export const loadMine = () => get<Record<string, string>>(K.mine, {});
export function saveMine(id: string, text: string) { const m = loadMine(); if (text.trim()) m[id] = text.trim(); else delete m[id]; set(K.mine, m); }
export function clearAll() { try { [K.log, K.mine, K.done].forEach((k) => localStorage.removeItem(k)); } catch { /* */ } }
