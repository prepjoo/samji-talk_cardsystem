'use client';
// 카드를 다 놓은 뒤: 소리 내어 말하기, 균형체크, 내 3으로 바꾸기, AI 꼬리질문
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { Card, CardSet, DECKS, QCARDS, Step } from '../lib/decks';
import { addLog, loadPass, saveMine } from '../lib/store';
import { copyText } from '../lib/prompt';
import type { Mode } from './Table';

const DOT = ['', 'd1', 'd2', 'd3'];

export default function After({ deckId, set, mode, step, cards, sec, mine, onMine, canPass, aiOn, onNext, nextLabel }: { deckId: string; set: CardSet; mode: Mode; step?: Step; cards: Card[]; sec?: number; mine: Record<string, string>; onMine: () => void; canPass: boolean; aiOn: boolean; onNext?: () => void; nextLabel?: string }) {
  const deck = DECKS[deckId];
  const [left, setLeft] = useState<number | null>(null);
  const [rec, setRec] = useState<MediaRecorder | null>(null);
  const [audio, setAudio] = useState('');
  const [bal, setBal] = useState<Record<string, string>>({});
  const [edit, setEdit] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [ai, setAi] = useState<{ busy?: boolean; text?: string; err?: string }>({});
  const [copied, setCopied] = useState<'' | 'ok' | 'show'>('');
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const top = useRef<HTMLDivElement>(null);
  useEffect(() => { top.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); return () => { if (timer.current) clearInterval(timer.current); }; }, []);

  const stop = () => { if (timer.current) clearInterval(timer.current); timer.current = null; if (rec && rec.state !== 'inactive') rec.stop(); setRec(null); };
  const start = async (withRec: boolean) => {
    stop(); setAudio('');
    if (withRec) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true }); const r = new MediaRecorder(stream); const chunks: Blob[] = [];
        r.ondataavailable = (e) => chunks.push(e.data);
        r.onstop = () => { setAudio(URL.createObjectURL(new Blob(chunks, { type: r.mimeType }))); stream.getTracks().forEach((t) => t.stop()); };
        r.start(); setRec(r);
      } catch { /* 마이크를 쓸 수 없으면 시계만 */ }
    }
    let s = sec || 30; setLeft(s);
    timer.current = setInterval(() => { s -= 1; setLeft(s); if (s <= 0) { stop(); addLog(deckId, `${set.name} · 소리 내어 말하기`); } }, 1000);
  };
  const lines = cards.map((c) => `${c.n} ${c.cell}: ${mine[c.id] || c.text}`);
  const ask = async () => {
    setAi({ busy: true });
    try {
      const res = await fetch('/api/ai', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ grade: deck.grade, question: mode === 'bundle' ? '' : set.question || '', lines, code: loadPass().code }) });
      const j = await res.json(); setAi(res.ok ? { text: j.text } : { err: j.error || 'AI가 답하지 못했습니다.' });
    } catch { setAi({ err: '연결이 끊겼습니다. 잠시 뒤에 다시 해 주세요.' }); }
  };
  const threes = cards.filter((c) => c.n === 3);
  const qset = QCARDS[deckId === 'book' ? 'jung' : deckId] || [];
  // 놓은 카드에 들어 있는 번호마다, 그 등급 질문 카드의 '나에게 묻는' 질문을 그대로 꺼냅니다.
  const checks = [1, 2, 3].filter((n) => cards.some((c) => c.n === n)).map((n) => {
    const q = qset.find((x) => x.kind === '세 마디 질문 카드' && x.front[0] === String(n));
    const L = (q?.back || '').split('\n'); const i = L.findIndex((l) => l.startsWith('나에게'));
    const qs: string[] = []; if (i >= 0) for (const l of L.slice(i + 1)) { if (l.trim().startsWith('·')) qs.push(l.trim().slice(1).trim()); else if (qs.length) break; }
    return { n, name: q?.front[1] || '', qs };
  }).filter((x) => x.qs.length);
  const prompt = copyText(deck.grade, mode === 'bundle' ? '' : set.question || '', lines);
  const copy = async () => { try { await navigator.clipboard.writeText(prompt); setCopied('ok'); } catch { setCopied('show'); } };
  const balance = qset.filter((q) => q.kind === '균형체크 카드');

  return (
    <section className="after" ref={top}>
      <h2>{mode === 'sort' ? '세 무더기를 모두 갈랐어요' : '카드가 제자리를 찾았어요'}</h2>
      {mode === 'sort' && <p>뒤집힌 카드의 숫자를 눈으로 확인해 보세요. 함정 카드에는 왜 함정인지가 적혀 있어요.</p>}
      {cards.length > 0 && (
        <>
          <ol className="say">{cards.map((c) => <li key={c.id}><i className={`dot ${DOT[c.n]}`}>{c.n}</i><span><b>{c.cell}</b> {mine[c.id] || c.text}</span></li>)}</ol>
          <div className="speak">
            <p>이제 손가락을 하나씩 접으며, 처음부터 끝까지 소리 내어 말해 보세요.</p>
            <div className="row">
              {left === null || left <= 0 ? <button className="btn gold" onClick={() => start(false)}>{sec || 30}초 시계 켜고 말하기</button> : <button className="btn" onClick={() => { stop(); setLeft(0); }}>그만</button>}
              {canPass && (left === null || left <= 0) && <button className="btn" onClick={() => start(true)}>녹음하며 말하기</button>}
              {left !== null && left > 0 && <span className="clock" role="timer">{left}</span>}
            </div>
            {audio && <audio controls src={audio} />}
            {audio && <p className="tip">녹음은 이 화면에서만 다시 들을 수 있고, 어디에도 저장되지 않습니다.</p>}
          </div>
        </>
      )}
      {checks.length > 0 && (
        <div className="checks">
          <h3>나에게 묻기</h3>
          <p>질문 카드의 질문으로 내 말을 스스로 살펴봐요. 점수는 없어요.</p>
          {checks.map((c) => (
            <div key={c.n} className="checkgrp">
              <b><i className={`dot ${DOT[c.n]}`}>{c.n}</i> {c.name}</b>
              <ul>{c.qs.map((q, i) => <li key={i}><label><input type="checkbox" /> <span>{q}</span></label></li>)}</ul>
            </div>
          ))}
        </div>
      )}
      {mode === 'bundle' && (
        <div className="bal">
          <h3>균형체크</h3>
          <p>먼저 가르고, 그다음 둘 다 있는지 봅니다. 점수는 없습니다.</p>
          {balance.map((b) => (
            <div key={b.front[2]} className="balrow">
              <span className="taeguk" aria-hidden="true" /><b>{b.front[2]}</b>
              <button className="btn" aria-pressed={bal[b.front[2]] === 'y'} onClick={() => setBal({ ...bal, [b.front[2]]: 'y' })}>있다</button>
              <button className="btn" aria-pressed={bal[b.front[2]] === 'n'} onClick={() => setBal({ ...bal, [b.front[2]]: 'n' })}>비어 있다</button>
            </div>
          ))}
        </div>
      )}
      {cards.length > 0 && (canPass ? (
        <div className="extra">
          {threes.length > 0 && (
            <div>
              <h3>내 3으로 바꾸기</h3>
              <p>3 카드 한 장을 내가 직접 겪고 센 것으로 바꿔 말해 보세요.</p>
              <div className="row">{threes.map((c, i) => <button key={c.id} className="btn" aria-pressed={edit === c.id} onClick={() => { setEdit(c.id); setDraft(mine[c.id] || ''); }}>3 증명 {threes.length > 1 ? `${'첫둘셋넷'[i]}째 장` : ''}{mine[c.id] ? ' · 바꿈' : ''}</button>)}</div>
              {edit && (
                <div className="mine">
                  <label htmlFor="mine-text">내가 겪고, 재고, 센 것을 한 문장으로</label>
                  <textarea id="mine-text" value={draft} onChange={(e) => setDraft(e.target.value)} rows={3} maxLength={200} />
                  <div className="row"><button className="btn gold" onClick={() => { saveMine(edit, draft); onMine(); setEdit(null); }}>카드에 넣기</button><button className="btn" onClick={() => { saveMine(edit, ''); onMine(); setEdit(null); }}>원래 카드로</button></div>
                </div>
              )}
            </div>
          )}
          <div>
            <h3>꼬리질문 받기</h3>
            <p>AI는 답을 써 주지 않고, 빈 곳을 묻기만 합니다.{deck.grade === '초급' ? ' 보호자와 함께 써요.' : ''}</p>
            <div className="row">
              {aiOn && <button className="btn" onClick={ask} disabled={ai.busy}>{ai.busy ? '묻는 중…' : '여기서 AI에게 받기'}</button>}
              <button className="btn" onClick={copy}>부탁 글 복사</button>
            </div>
            {copied === 'ok' && <p className="tip" role="status">복사했어요. 평소 쓰는 AI 대화창에 붙여 넣으세요. AI가 답을 써 주면 “질문만 해 줘”라고 다시 말해요.</p>}
            {copied === 'show' && <><p className="tip">자동 복사가 막혀 있어요. 아래 글을 길게 눌러 복사하세요.</p><textarea className="copybox" readOnly value={prompt} rows={6} onFocus={(e) => e.currentTarget.select()} /></>}
            {ai.text && <div className="aibox">{ai.text.split('\n').filter(Boolean).map((l, i) => <p key={i}>{l}</p>)}</div>}
            {ai.err && <p className="warn">{ai.err}</p>}
          </div>
        </div>
      ) : <p className="tip">이용권이 있으면 내 3으로 바꾸기, 녹음, 꼬리질문 받기를 쓸 수 있어요. <Link href="/pass">이용권 넣기</Link></p>)}
      {onNext && <button className="btn gold next" onClick={onNext}>{nextLabel || '다음으로'}</button>}
    </section>
  );
}
