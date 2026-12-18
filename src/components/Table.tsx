'use client';
// 카드 테이블: 카드를 나눠 주고, 섞고, 뒤집고, 끌어서 무더기나 자리에 놓는 탁자.
// 놀이마다 자리(zone)만 달라지고, 카드를 다루는 손은 같습니다.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Card, CardSet, DECKS, FACE, Step, bundleOf, judge, real, traps, treeOf } from '../lib/decks';
import { addLog, markDone } from '../lib/store';
import After from './After';

const CW = 128, CH = 180;
export type Mode = 'sort' | 'pair' | 'step' | 'bundle' | 'free';
type Zone = { id: string; x: number; y: number; w: number; h: number; kind: 'pile' | 'slot'; n?: number; label: string; expect?: Card; row?: string };
type P = { c: Card; x: number; y: number; r: number; up: boolean; z: number; zone: string | null; fixed?: boolean; ord: number; setId: string };
type Plan = { W: number; H: number; free: { x: number; y: number; w: number; h: number }; zones: Zone[]; cards: { c: Card; setId: string; fixedAt?: string }[]; sec?: number };

function plan(deckId: string, set: CardSet, mode: Mode, step: Step | undefined, tall: boolean): Plan {
  const W = tall ? 600 : 1200, M = 20;
  let cards: Plan['cards'] = []; const zones: Zone[] = []; let free = { x: M, y: M, w: W - 2 * M, h: 0 }; let H = 0; let sec: number | undefined;
  const perRow = Math.floor((W - 2 * M) / (CW + 10));
  const freeH = (n: number, w: number) => Math.max(1, Math.ceil(n / Math.max(1, Math.floor(w / (CW + 10))))) * (CH + 16) + 16;
  if (mode === 'sort' || mode === 'free') {
    cards = set.cards.map((c) => ({ c, setId: set.id }));
    free.h = freeH(cards.length, free.w) + (mode === 'free' ? 200 : 0);
    H = free.y + free.h + M;
    if (mode === 'sort') {
      const names = [[1, '종 · 내 생각의 제목'], [2, '인 · 까닭'], [3, '유 · 확인할 수 있는 것']] as [number, string][];
      const list: { id: string; n?: number; label: string }[] = names.map(([n, label]) => ({ id: `p${n}`, n, label }));
      if (traps(set).length) list.push({ id: 'trap', label: '함정 · 맞지 않는 카드' });
      const cols = tall ? 2 : list.length, zw = (W - 2 * M - (cols - 1) * 14) / cols, zh = CH + 56;
      list.forEach((z, i) => zones.push({ ...z, kind: 'pile', x: M + (i % cols) * (zw + 14), y: H + Math.floor(i / cols) * (zh + 14), w: zw, h: zh }));
      H += Math.ceil(list.length / cols) * (zh + 14) + M - 14;
    }
  } else if (mode === 'step' && step) {
    const rs = real(set); const exp = step.idx.map((i) => rs[i]);
    cards = exp.map((c) => ({ c, setId: set.id })); if (step.withTraps) cards.push(...traps(set).map((c) => ({ c, setId: set.id })));
    free.h = freeH(cards.length, free.w); sec = step.sec;
    const y0 = free.y + free.h + 14, rows = Math.ceil(exp.length / perRow), rowW = Math.min(exp.length, perRow) * (CW + 10) - 10, x0 = (W - rowW) / 2;
    exp.forEach((c, i) => zones.push({ id: `s${i}`, kind: 'slot', n: c.n, label: c.cell, expect: c, x: x0 + (i % perRow) * (CW + 10), y: y0 + Math.floor(i / perRow) * (CH + 40), w: CW, h: CH }));
    H = y0 + rows * (CH + 40) + M;
  } else if (mode === 'pair') {
    const tr = treeOf(deckId, set)!; const rs = real(set);
    const cols = Math.max(...tr.pos.map((p) => p[0])) + 1, rows = Math.max(...tr.pos.map((p) => p[1])) + 1;
    const bw = cols * (CW + 12), bh = Math.ceil(rows) * (CH + 40);
    rs.forEach((c, i) => zones.push({ id: `s${i}`, kind: 'slot', n: c.n, label: c.cell, expect: c, x: M + tr.pos[i][0] * (CW + 12), y: M + tr.pos[i][1] * (CH + 40), w: CW, h: CH }));
    cards = rs.map((c, i) => ({ c, setId: set.id, fixedAt: tr.fixed.includes(i) ? `s${i}` : undefined }));
    const loose = cards.filter((c) => !c.fixedAt).length;
    if (!tall && W - bw - 3 * M >= 2 * (CW + 10)) { free = { x: bw + 2 * M, y: M, w: W - bw - 3 * M, h: Math.max(bh, freeH(loose, W - bw - 3 * M)) }; H = Math.max(bh, free.h) + 2 * M; }
    else { free = { x: M, y: bh + 2 * M, w: W - 2 * M, h: freeH(loose, W - 2 * M) }; H = free.y + free.h + M; }
  } else {
    const b = bundleOf(deckId); sec = 60;
    const bw = 4 * (CW + 10), rowH = CH + 62;
    b.forEach((part, r) => { const rs = real(part.set); part.idx.forEach((ix, k) => { const c = rs[ix]; cards.push({ c, setId: part.set.id }); zones.push({ id: `s${r * 4 + k}`, kind: 'slot', n: c.n, label: c.cell, expect: c, row: k === 0 ? part.set.name : undefined, x: M + k * (CW + 10), y: M + 26 + r * rowH, w: CW, h: CH }); }); });
    const bh = 3 * rowH + 10;
    if (!tall) { free = { x: bw + 2 * M, y: M, w: W - bw - 3 * M, h: Math.max(bh, freeH(12, W - bw - 3 * M)) }; H = free.h + 2 * M; }
    else { free = { x: M, y: bh + 2 * M, w: W - 2 * M, h: freeH(12, W - 2 * M) }; H = free.y + free.h + M; }
  }
  return { W, H, free, zones, cards, sec };
}

function scatter(n: number, free: Plan['free'], neat = false): { x: number; y: number; r: number }[] {
  const cols = Math.max(1, Math.floor(free.w / (CW + 10))), rows = Math.ceil(n / cols);
  const cw = free.w / Math.min(cols, Math.max(n, 1)), ch = Math.min(CH + 16, (free.h - 8) / rows);
  const order = Array.from({ length: n }, (_, i) => i).sort(() => Math.random() - 0.5);
  return Array.from({ length: n }, (_, k) => {
    const i = order[k], jx = neat ? 0 : (Math.random() - 0.5) * 14, jy = neat ? 0 : (Math.random() - 0.5) * 12;
    return { x: free.x + (i % cols) * Math.min(cw, CW + 10) + (Math.min(cw, CW + 10) - CW) / 2 + jx + Math.max(0, (free.w - Math.min(cols, n) * Math.min(cw, CW + 10)) / 2), y: free.y + 8 + Math.floor(i / cols) * ch + jy, r: neat ? 0 : (Math.random() - 0.5) * 10 };
  });
}

const DOT = ['', 'd1', 'd2', 'd3'];
const JONG = ['', '종宗', '인因', '유喩'];

export default function Table({ deckId, set, mode, step, mine, onMine, canPass, aiOn, onNext, nextLabel }: { deckId: string; set: CardSet; mode: Mode; step?: Step; mine: Record<string, string>; onMine: () => void; canPass: boolean; aiOn: boolean; onNext?: () => void; nextLabel?: string }) {
  const wrap = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(1200);
  const tall = width < 760;
  const pl = useMemo(() => plan(deckId, set, mode, step, tall), [deckId, set, mode, step, tall]);
  const scale = Math.min(1, width / pl.W);
  const [ps, setPs] = useState<P[]>([]);
  const [dealt, setDealt] = useState(false);
  const [dealing, setDealing] = useState(false);
  const [sel, setSel] = useState<string | null>(null);
  const [msg, setMsg] = useState('');
  const [done, setDone] = useState(false);
  const [shake, setShake] = useState<string[]>([]);
  const zc = useRef(10); const ord = useRef(0);
  const drag = useRef<{ id: string; sx: number; sy: number; ox: number; oy: number; moved: boolean } | null>(null);
  const lastTap = useRef<{ id: string; t: number }>({ id: '', t: 0 });
  const [dragId, setDragId] = useState<string | null>(null);
  const deck = DECKS[deckId];

  useEffect(() => {
    const el = wrap.current; if (!el) return;
    const fit = () => { if (el.clientWidth > 0) setWidth(el.clientWidth); };
    const ro = new ResizeObserver(fit); ro.observe(el); fit();
    return () => ro.disconnect();
  }, []);

  const zoneOf = useCallback((id: string) => pl.zones.find((z) => z.id === id), [pl]);
  const restack = useCallback((list: P[]): P[] => {
    const out = list.map((p) => ({ ...p }));
    pl.zones.filter((z) => z.kind === 'pile').forEach((z) => {
      const inz = out.filter((p) => p.zone === z.id).sort((a, b) => a.ord - b.ord);
      const stepX = inz.length > 1 ? Math.min(34, (z.w - 20 - CW) / (inz.length - 1)) : 0;
      inz.forEach((p, i) => { p.x = z.x + 10 + i * stepX; p.y = z.y + 44; p.r = 0; p.z = 20 + i; });
    });
    return out;
  }, [pl]);

  // 처음 한 번: 카드를 덱 자리에 쌓아 둡니다. (놀이나 걸음이 바뀌면 이 부품이 새로 만들어집니다)
  const first = useRef(true);
  useEffect(() => {
    const dx = pl.free.x + 14, dy = pl.free.y + 14;
    if (first.current) {
      first.current = false;
      setPs(pl.cards.map((k, i) => {
        const z = k.fixedAt ? zoneOf(k.fixedAt) : undefined;
        return z ? { c: k.c, setId: k.setId, x: z.x, y: z.y, r: 0, up: true, z: 1, zone: z.id, fixed: true, ord: 0 } : { c: k.c, setId: k.setId, x: dx + i * 0.6, y: dy - i * 0.6, r: 0, up: true, z: 2 + i, zone: null, ord: 0 };
      }));
      return;
    }
    // 화면 폭이 바뀌어 자리 배치만 달라졌을 때: 놓은 카드는 그대로 두고 새 자리로 옮깁니다.
    setPs((cur) => {
      const loose = cur.filter((p) => !p.zone); const sp = scatter(loose.length, pl.free); let k = 0;
      return restack(cur.map((p) => { const z = p.zone ? zoneOf(p.zone) : undefined; if (z && z.kind === 'slot') return { ...p, x: z.x, y: z.y }; if (z) return p; return dealt ? { ...p, ...sp[k++] } : { ...p, x: dx, y: dy }; }));
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pl]);

  const deal = () => {
    setDealt(true); setDealing(true);
    requestAnimationFrame(() => requestAnimationFrame(() => {
      setPs((cur) => { const loose = cur.filter((p) => !p.fixed); const sp = scatter(loose.length, pl.free); let k = 0; return cur.map((p) => (p.fixed ? p : { ...p, ...sp[k++] })); });
      setTimeout(() => setDealing(false), 500 + pl.cards.length * 60);
    }));
  };
  const looseDo = (fn: (list: P[]) => { x: number; y: number; r: number }[] | null, flip?: boolean) => setPs((cur) => {
    const loose = cur.filter((p) => !p.zone); const sp = fn(loose); let k = 0;
    return cur.map((p) => (p.zone ? p : { ...p, ...(sp ? sp[k++] : {}), up: flip ? !p.up : p.up }));
  });
  const shuffle = () => {
    const cx = pl.free.x + pl.free.w / 2 - CW / 2, cy = pl.free.y + pl.free.h / 2 - CH / 2;
    looseDo((l) => l.map((_, i) => ({ x: cx + i * 0.5, y: cy - i * 0.5, r: 0 })));
    setTimeout(() => looseDo((l) => scatter(l.length, pl.free)), 380);
  };
  const gather = () => { const cx = pl.free.x + pl.free.w / 2 - CW / 2, cy = pl.free.y + pl.free.h / 2 - CH / 2; looseDo((l) => l.map((_, i) => ({ x: cx + i * 1.2, y: cy - i * 1.2, r: 0 }))); };
  const spread = () => looseDo((l) => scatter(l.length, pl.free, true).sort((a, b) => a.y - b.y || a.x - b.x));
  const flipAll = () => looseDo(() => null, true);
  const flip = (id: string) => setPs((cur) => cur.map((p) => (p.c.id === id ? { ...p, up: !p.up } : p)));

  const send = useCallback((id: string, zid: string | null, at?: { x: number; y: number }) => {
    setPs((cur) => {
      let list = cur.map((p) => ({ ...p })); const me = list.find((p) => p.c.id === id)!; if (me.fixed) return cur;
      const z = zid ? zoneOf(zid) : undefined;
      const home = () => { const s = scatter(1, { x: pl.free.x + Math.random() * Math.max(1, pl.free.w - CW - 20), y: pl.free.y + Math.random() * Math.max(1, pl.free.h - CH - 20), w: CW + 10, h: CH + 20 })[0]; return s; };
      if (z && z.kind === 'slot') {
        const occ = list.find((p) => p.zone === z.id && p.c.id !== id);
        if (occ?.fixed) { Object.assign(me, home(), { zone: null }); }
        else { if (occ) Object.assign(occ, home(), { zone: null, z: ++zc.current }); Object.assign(me, { x: z.x, y: z.y, r: 0, zone: z.id, z: ++zc.current }); }
      } else if (z) { Object.assign(me, { zone: z.id, ord: ++ord.current }); }
      else { const pos = at || home(); Object.assign(me, { zone: null, x: Math.max(0, Math.min(pl.W - CW, pos.x)), y: Math.max(0, Math.min(pl.H - CH, pos.y)), z: ++zc.current }); if (!at) me.r = (Math.random() - 0.5) * 8; }
      list = restack(list); return list;
    });
    setDone(false); setMsg('');
  }, [pl, zoneOf, restack]);

  const nextEmpty = () => pl.zones.find((z) => z.kind === 'slot' && !ps.some((p) => p.zone === z.id))?.id;

  const down = (e: React.PointerEvent, p: P) => {
    if (p.fixed || !dealt) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    drag.current = { id: p.c.id, sx: e.clientX, sy: e.clientY, ox: p.x, oy: p.y, moved: false };
    setPs((cur) => cur.map((q) => (q.c.id === p.c.id ? { ...q, z: ++zc.current + 100 } : q)));
  };
  const move = (e: React.PointerEvent) => {
    const d = drag.current; if (!d) return;
    const dx = (e.clientX - d.sx) / scale, dy = (e.clientY - d.sy) / scale;
    if (!d.moved && Math.hypot(dx, dy) < 7) return;
    if (!d.moved) { d.moved = true; setDragId(d.id); }
    setPs((cur) => cur.map((q) => (q.c.id === d.id ? { ...q, x: d.ox + dx, y: d.oy + dy, r: 0 } : q)));
  };
  const up = () => {
    const d = drag.current; drag.current = null; setDragId(null); if (!d) return;
    if (!d.moved) {
      const now = Date.now();
      if (lastTap.current.id === d.id && now - lastTap.current.t < 380) { flip(d.id); lastTap.current = { id: '', t: 0 }; }
      else { lastTap.current = { id: d.id, t: now }; setSel(d.id); }
      return;
    }
    const me = ps.find((p) => p.c.id === d.id); if (!me) return;
    const cx = me.x + CW / 2, cy = me.y + CH / 2;
    const z = pl.zones.find((q) => cx >= q.x - 8 && cx <= q.x + q.w + 8 && cy >= q.y - 8 && cy <= q.y + q.h + 8);
    send(d.id, z ? z.id : null, { x: me.x, y: me.y }); setSel(d.id);
  };

  const check = () => {
    if (mode === 'sort') {
      const placed = ps.filter((p) => p.zone); const left = ps.length - placed.length;
      const wrong = placed.filter((p) => (p.c.trap ? p.zone !== 'trap' : p.zone !== `p${p.c.n}`));
      setPs((cur) => restack(cur.map((p) => { if (!p.zone) return p; const bad = wrong.some((w) => w.c.id === p.c.id); if (!bad) return { ...p, up: false }; const s = scatter(1, { x: pl.free.x + Math.random() * Math.max(1, pl.free.w - CW - 20), y: pl.free.y + 10, w: CW + 10, h: pl.free.h - 20 })[0]; return { ...p, ...s, zone: null, z: ++zc.current }; })));
      setShake(wrong.map((w) => w.c.id)); setTimeout(() => setShake([]), 600);
      if (!wrong.length && !left) finish('무더기 나누기');
      else setMsg(wrong.length ? `다시 볼 카드가 ${wrong.length}장 있어요. 탁자로 돌아왔어요. 왜 거기가 아닌지 따져 보세요.` : `맞게 놓았어요. 아직 탁자에 ${left}장이 남아 있어요.`);
      return;
    }
    const slots = pl.zones.filter((z) => z.kind === 'slot');
    const placed = slots.map((z) => ps.find((p) => p.zone === z.id)?.c || null);
    const ok = judge(slots.map((z) => z.expect!), placed);
    const wrongIds = slots.filter((z, i) => placed[i] && !ok[i]).map((z, i2) => ps.find((p) => p.zone === z.id)!.c.id);
    const empty = placed.filter((c) => !c).length;
    if (wrongIds.length) {
      const trapHit = ps.some((p) => wrongIds.includes(p.c.id) && p.c.trap);
      wrongIds.forEach((id) => send(id, null)); setShake(wrongIds); setTimeout(() => setShake([]), 600);
      setMsg(trapHit ? '함정 카드가 섞여 있었어요. 다시 볼 카드는 탁자로 돌아왔어요.' : `다시 볼 카드가 ${wrongIds.length}장 있어요. 탁자로 돌아왔어요.`);
    } else if (empty) setMsg(`여기까지는 맞아요. 빈 자리가 ${empty}곳 남았어요.`);
    else finish(mode === 'bundle' ? '꾸러미 잇기' : mode === 'pair' ? '짝 맞추기' : `${step?.name} ${step?.code}`);
  };
  const finish = (what: string) => {
    setDone(true); setMsg('');
    addLog(deckId, `${set.name} · ${what}`); markDone(`${deckId}/${mode === 'bundle' ? 'bundle' : set.id}/${mode === 'step' ? step?.id : mode}`);
  };

  const selP = ps.find((p) => p.c.id === sel);
  const textOf = (c: Card) => mine[c.id] || c.text;
  const spoken = useMemo(() => pl.zones.filter((z) => z.kind === 'slot').map((z) => ps.find((p) => p.zone === z.id)?.c).filter(Boolean) as Card[], [pl, ps]);

  return (
    <div className="tbl">
      <div className="tools">
        {!dealt ? <button className="btn gold" onClick={deal}>카드 나눠 주기</button> : (
          <>
            <button className="btn" onClick={shuffle}>섞기</button>
            <button className="btn" onClick={flipAll}>모두 뒤집기</button>
            <button className="btn" onClick={gather}>모으기</button>
            <button className="btn" onClick={spread}>펼치기</button>
            {mode !== 'free' && <button className="btn gold" onClick={check}>{mode === 'sort' ? '뒤집어 확인' : '맞게 놓았나요?'}</button>}
          </>
        )}
        {msg && <span className="msg" role="status">{msg}</span>}
      </div>
      <div ref={wrap} className="stagewrap" style={{ height: pl.H * scale }}>
        <div className="stage" style={{ width: pl.W, height: pl.H, transform: `scale(${scale})` }} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
          {pl.zones.map((z) => (
            <div key={z.id} className={`zone ${z.kind}`} style={{ left: z.x, top: z.y, width: z.w, height: z.h }}>
              {z.row && <span className="rowname">{z.row}</span>}
              <span className={`zlabel ${z.kind}`}>{z.n ? <i className={`dot ${DOT[z.n]}`}>{z.n}</i> : null}{z.label}</span>
            </div>
          ))}
          {!dealt && <button className="deckstack" style={{ left: pl.free.x + 14, top: pl.free.y + 14 }} onClick={deal} aria-label="카드 나눠 주기"><img src="/img/back.jpg" alt="" /><img src="/img/back.jpg" alt="" /><img src="/img/back.jpg" alt="" /></button>}
          {ps.map((p, i) => (
            <div key={p.c.id} className={`pc${p.c.id === dragId ? ' drag' : ''}${p.c.id === sel ? ' sel' : ''}${p.fixed ? ' fixed' : ''}${shake.includes(p.c.id) ? ' shake' : ''}`}
              style={{ left: p.x, top: p.y, zIndex: p.z, transform: `rotate(${p.r}deg)`, visibility: dealt || p.fixed ? 'visible' : 'hidden', transitionDelay: dealing ? `${i * 60}ms` : '0ms' }}
              onPointerDown={(e) => down(e, p)} role="button" tabIndex={0} aria-label={p.up ? textOf(p.c) : `${p.c.n} ${p.c.cell}`}
              onKeyDown={(e) => { if (e.key === 'Enter') setSel(p.c.id); if (e.key === ' ') { e.preventDefault(); flip(p.c.id); } }}>
              <div className={`flipper${p.up ? '' : ' flipped'}`}>
                <div className="face text"><span className="tag">{deck.grade} · {DECKS[deckId].sets[p.setId].name}{mine[p.c.id] ? ' · 내 카드' : ''}</span><span className={`tx${textOf(p.c).length > 92 ? ' xl' : textOf(p.c).length > 60 ? ' lg' : ''}`}>{textOf(p.c)}</span></div>
                <div className="face num" style={{ backgroundImage: `url(/img/frame${p.c.n}.jpg)` }}>
                  <img className="who" src={`/img/${FACE[p.setId]}.jpg`} alt="" />
                  <i className={`dot big ${DOT[p.c.n]}`}>{p.c.n}</i><b>{JONG[p.c.n]}</b><span>{p.c.n} {p.c.cell}{p.c.eng ? ` · ${p.c.eng}` : ''}</span>
                  {p.c.trap && <em>함정 · {p.c.trap}</em>}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
      {selP && dealt && (
        <div className="hand">
          <div className="handcard">{selP.up ? <p>{textOf(selP.c)}</p> : <p><i className={`dot ${DOT[selP.c.n]}`}>{selP.c.n}</i> {selP.c.cell}{selP.c.trap ? ` · 함정: ${selP.c.trap}` : ''}</p>}</div>
          {!selP.fixed && (
            <div className="handbtns">
              <button className="btn" onClick={() => flip(selP.c.id)}>뒤집기</button>
              {pl.zones.filter((z) => z.kind === 'pile').map((z) => <button key={z.id} className="btn" onClick={() => send(selP.c.id, z.id)}>{z.n ? <i className={`dot ${DOT[z.n]}`}>{z.n}</i> : '함정'} 무더기로</button>)}
              {pl.zones.some((z) => z.kind === 'slot') && nextEmpty() && selP.zone === null && <button className="btn" onClick={() => send(selP.c.id, nextEmpty()!)}>다음 빈 자리에</button>}
              {selP.zone && <button className="btn" onClick={() => send(selP.c.id, null)}>탁자로 되돌리기</button>}
            </div>
          )}
          <p className="tip">카드를 끌어서 옮기거나, 한 번 눌러 고른 뒤 단추로 보냅니다. 두 번 누르면 뒤집힙니다.</p>
        </div>
      )}
      {done && <After deckId={deckId} set={set} mode={mode} step={step} cards={mode === 'sort' || mode === 'free' ? [] : spoken} sec={pl.sec} mine={mine} onMine={onMine} canPass={canPass} aiOn={aiOn} onNext={onNext} nextLabel={nextLabel} />}
    </div>
  );
}
