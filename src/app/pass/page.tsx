'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { DECKS } from '../../lib/decks';
import { Pass, loadPass, savePass } from '../../lib/store';

export default function PassPage() {
  const [code, setCode] = useState(''); const [pass, setPass] = useState<Pass>({}); const [msg, setMsg] = useState(''); const [open, setOpen] = useState(false);
  useEffect(() => { setPass(loadPass()); fetch('/api/pass').then((r) => r.json()).then((j) => setOpen(!!j.open)).catch(() => {}); }, []);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setMsg('');
    try {
      const res = await fetch('/api/pass', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ code }) }); const j = await res.json();
      if (!res.ok) { setMsg(j.error); return; }
      const p = loadPass();
      if (j.all) { p.all = true; p.code = code.trim(); setMsg('이용권이 열렸습니다. 모든 카드와 기능을 쓸 수 있어요.'); }
      else if (j.deck) { p.decks = [...new Set([...(p.decks || []), j.deck])]; setMsg(`${DECKS[j.deck]?.vol || ''} 카드가 열렸습니다.`); }
      else if (j.open) setMsg('지금은 시범 기간이라 코드 없이 모두 열려 있습니다.');
      savePass(p); setPass(p); setCode('');
    } catch { setMsg('연결이 끊겼습니다. 잠시 뒤에 다시 해 주세요.'); }
  };
  return (
    <main className="narrow">
      <Link className="back" href="/">← 로비</Link>
      <h1>코드 넣기</h1>
      <p className="lead">카드 상자 안의 코드를 넣으면 그 권의 카드가 열립니다. 이용권 코드를 넣으면 모든 권과 함께 내 3으로 바꾸기, 녹음, AI 꼬리질문이 열립니다.</p>
      {open && <p className="opennote">지금은 시범 기간이라 모든 카드와 기능이 열려 있습니다.</p>}
      <form className="paper" onSubmit={submit}>
        <label htmlFor="code">코드</label>
        <input id="code" value={code} onChange={(e) => setCode(e.target.value)} autoComplete="off" autoCapitalize="characters" placeholder="예: ABCD-1234" />
        <button className="btn gold" type="submit" disabled={!code.trim()}>열기</button>
        {msg && <p role="status">{msg}</p>}
      </form>
      <div className="paper">
        <h2>이 기기에 열린 것</h2>
        <ul className="plain">
          <li>기본형 카드: 누구나</li>
          {(pass.decks || []).map((d) => <li key={d}>{DECKS[d]?.vol} 『{DECKS[d]?.title}』</li>)}
          {pass.all && <li>이용권: 모든 권과 기능</li>}
        </ul>
        <p className="tip">가입이 없어서, 열린 내용은 이 기기에만 기억됩니다. 다른 기기에서는 코드를 한 번 더 넣어 주세요.</p>
      </div>
    </main>
  );
}
