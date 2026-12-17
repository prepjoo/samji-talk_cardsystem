'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { DECKS } from '../../lib/decks';
import { Log, clearAll, loadLog, loadMine, saveMine } from '../../lib/store';

export default function My() {
  const [log, setLog] = useState<Log[]>([]); const [mine, setMine] = useState<Record<string, string>>({}); const [ask, setAsk] = useState(false);
  const load = () => { setLog(loadLog()); setMine(loadMine()); };
  useEffect(load, []);
  const days = [...new Set(log.map((l) => l.at.slice(0, 10)))];
  const find = (id: string) => { for (const d of Object.values(DECKS)) for (const s of Object.values(d.sets)) { const c = s.cards.find((x) => x.id === id); if (c) return { d, s, c }; } return null; };
  return (
    <main className="narrow">
      <Link className="back" href="/">← 로비</Link>
      <h1>내 기록</h1>
      <p className="lead">한 놀이의 차례만 남깁니다. 점수와 순위는 없습니다. 기록은 이 기기에만 있습니다.</p>
      <div className="paper">
        <h2>내가 바꾼 카드</h2>
        {Object.keys(mine).length === 0 ? <p>아직 없습니다. 카드를 다 놓은 뒤 ‘내 3으로 바꾸기’에서 만들 수 있어요.</p> : (
          <ul className="plain">{Object.entries(mine).map(([id, text]) => { const f = find(id); return <li key={id}><b>{f ? `${f.d.vol} · ${f.s.name}` : id}</b><span>{text}</span><small>원래 카드: {f?.c.text}</small><button className="btn" onClick={() => { saveMine(id, ''); load(); }}>원래 카드로</button></li>; })}</ul>
        )}
      </div>
      <div className="paper">
        <h2>한 놀이</h2>
        {days.length === 0 ? <p>아직 없습니다.</p> : days.map((d) => <div key={d}><h3>{d}</h3><ul className="plain">{log.filter((l) => l.at.startsWith(d)).map((l, i) => <li key={i}><b>{DECKS[l.deck]?.vol}</b><span>{l.what}</span></li>)}</ul></div>)}
      </div>
      <div className="row">{!ask ? <button className="btn" onClick={() => setAsk(true)}>이 기기의 기록 모두 지우기</button> : <><span>정말 지울까요? 되돌릴 수 없습니다.</span><button className="btn gold" onClick={() => { clearAll(); load(); setAsk(false); }}>지우기</button><button className="btn" onClick={() => setAsk(false)}>그만두기</button></>}</div>
    </main>
  );
}
