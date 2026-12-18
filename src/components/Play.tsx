'use client';
// 한 덱의 놀이판: 세트와 놀이, 걸음을 고르고 탁자를 엽니다.
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { ASK_CHOICES, DECKS, FACE, GUIDE_NAME, QCARDS, TALK, bundleOf, setsOf, stepsOf, treeOf } from '../lib/decks';
import { Pass, canUse, hasPass, loadDone, loadMine, loadPass } from '../lib/store';
import Table, { Mode } from './Table';

type Pick = { set: string; mode: Mode | 'ask'; step?: string };

export default function Play({ deckId }: { deckId: string }) {
  const deck = DECKS[deckId]; const sets = setsOf(deckId);
  const [pick, setPick] = useState<Pick>({ set: sets[0].id, mode: 'step', step: 's1' });
  const [pass, setPass] = useState<Pass>({}); const [mine, setMine] = useState<Record<string, string>>({}); const [done, setDone] = useState<Record<string, string>>({});
  const [qopen, setQopen] = useState(false); const [aiOn, setAiOn] = useState(false); const [ready, setReady] = useState(false);
  useEffect(() => {
    setMine(loadMine()); setDone(loadDone());
    fetch('/api/pass').then((r) => r.json()).then((j) => { setAiOn(!!j.ai); setPass(j.open ? { open: true } : loadPass()); }).catch(() => setPass(loadPass())).finally(() => setReady(true));
  }, []);
  const set = deck.sets[pick.set]; const steps = useMemo(() => stepsOf(deckId, set), [deckId, set]);
  const step = steps.find((s) => s.id === pick.step);
  const bundle = bundleOf(deckId).length > 0; const tree = treeOf(deckId, set);
  const locked = ready && !canUse(pass, deckId, pick.mode === 'bundle' || pick.mode === 'ask' ? 'x' : pick.set);
  const who = pick.mode === 'bundle' || pick.mode === 'ask' ? 'samjang' : FACE[pick.set];
  const menu: { mode: Mode; step?: string; label: string }[] = [
    { mode: 'sort', label: '세 무더기로 나누기' },
    ...(tree ? [{ mode: 'pair' as Mode, label: '짝 맞추기' }] : []),
    ...steps.map((s) => ({ mode: 'step' as Mode, step: s.id, label: `${s.name} ${deckId === 'book' ? '' : s.code}${s.star ? ' ★' : ''}` })),
    { mode: 'free', label: '자유 탁자' },
  ];
  const cur = menu.findIndex((m) => m.mode === pick.mode && m.step === pick.step);
  const next = cur >= 0 && cur < menu.length - 2 ? menu[cur + 1] : undefined;
  const qcards = QCARDS[deckId === 'book' ? 'jung' : deckId] || [];
  const refresh = () => { setMine(loadMine()); setDone(loadDone()); };

  return (
    <main className="play">
      <header className="playhead">
        <div><Link className="back" href="/">← 로비</Link><h1>{deck.vol} <span>『{deck.title}』</span></h1></div>
        <nav className="sets" aria-label="세트 고르기">
          {sets.map((s) => <button key={s.id} aria-pressed={pick.set === s.id && pick.mode !== 'bundle' && pick.mode !== 'ask'} onClick={() => setPick({ set: s.id, mode: 'step', step: stepsOf(deckId, s)[0].id })}>{s.name}{ready && !canUse(pass, deckId, s.id) ? ' · 잠김' : ''}</button>)}
          {bundle && <button aria-pressed={pick.mode === 'bundle'} onClick={() => setPick({ set: 'crib', mode: 'bundle' })}>꾸러미 잇기</button>}
          {deckId !== 'book' && <button aria-pressed={pick.mode === 'ask'} onClick={() => setPick({ set: sets[0].id, mode: 'ask' })}>따져 묻기</button>}
        </nav>
      </header>
      {pick.mode !== 'bundle' && pick.mode !== 'ask' && (
        <nav className="modes" aria-label="놀이 고르기">
          {menu.map((m) => <button key={m.label} aria-pressed={pick.mode === m.mode && pick.step === m.step} onClick={() => setPick({ set: pick.set, mode: m.mode, step: m.step })}>{m.label}{done[`${deckId}/${pick.set}/${m.mode === 'step' ? m.step : m.mode}`] ? ' ✓' : ''}</button>)}
        </nav>
      )}
      <div className="qstrip">
        <img src={`/img/${who}.jpg`} alt={GUIDE_NAME[who]} />
        <div>
          {pick.mode === 'bundle' ? <><b>세 세트를 한 이야기로</b><p>크립이 문제를 꺼내고, 프렙이 알게 된 것을 증명하고, 아하가 할 일을 권합니다. 열두 장을 놓고 1분 동안 말해 보세요.</p></>
            : pick.mode === 'ask' ? <><b>따져 묻기</b><p>상대의 말에서 빈 곳을 찾아, 맞는 질문 카드를 내밉니다.</p></>
              : <><b>질문 · {set.question}</b>{step && pick.mode === 'step' && step.hint && <p>막히면 이렇게 물어요. “{step.hint}”</p>}{pick.mode === 'sort' && <p>문장을 읽고 1·2·3 세 무더기로 나눠요.{set.cards.some((c) => c.trap) ? ' 어디에도 맞지 않는 두 장은 함정이에요.' : ''}</p>}{pick.mode === 'pair' && <p>놓여 있는 카드 옆에, 그 카드를 받쳐 주는 짝을 찾아 놓아요.</p>}{pick.mode === 'free' && <p>정해진 자리가 없는 탁자예요. 마음껏 섞고, 뒤집고, 늘어놓아 보세요.</p>}</>}
        </div>
        <button className="btn" onClick={() => setQopen(true)}>질문 카드 꺼내기</button>
      </div>
      {locked ? (
        <div className="lock"><h2>이 세트는 카드를 산 분께 열립니다</h2><p>카드 상자 안의 코드나 이용권 코드를 넣으면 바로 열립니다. 기본형 카드는 누구나 해 볼 수 있어요.</p><Link className="btn gold" href="/pass">코드 넣기</Link></div>
      ) : pick.mode === 'ask' ? <Ask /> : (
        <Table key={`${pick.set}-${pick.mode}-${pick.step}`} deckId={deckId} set={set} mode={pick.mode} step={step} mine={mine} onMine={refresh} canPass={hasPass(pass)} aiOn={aiOn}
          onNext={next ? () => { refresh(); setPick({ set: pick.set, mode: next.mode, step: next.step }); window.scrollTo({ top: 0, behavior: 'smooth' }); } : undefined} nextLabel={next ? `다음: ${next.label}` : undefined} />
      )}
      {qopen && (
        <div className="modal" role="dialog" aria-modal="true" aria-label="질문 카드" onClick={() => setQopen(false)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <div className="sheethead"><h2>질문 카드</h2><button className="btn" onClick={() => setQopen(false)}>닫기</button></div>
            <p className="tip">질문 카드는 세 순간에만 꺼냅니다. 막혀서 카드를 못 고를 때, 엉뚱한 자리에 놓았을 때, 다 놓고 균형을 볼 때.</p>
            <div className="qgrid">{qcards.map((q, i) => <details key={i}><summary>{q.kind === '세 마디 질문 카드' ? <><i className={`dot d${q.front[0]}`}>{q.front[0]}</i> {q.front[1]}</> : q.front[2]}<small>{q.kind}</small></summary><div className="qback">{q.back.split('\n').map((l, k) => (l.trim() ? <p key={k}>{l}</p> : null))}</div></details>)}</div>
          </div>
        </div>
      )}
    </main>
  );
}

function Ask() {
  const [i, setI] = useState(0); const [res, setRes] = useState<'ok' | 'no' | null>(null);
  const t = TALK[i];
  return (
    <section className="ask">
      <div className="askcard"><small>{t.who}의 말</small><p>{t.say}</p></div>
      <p>이 말에는 빈 곳이 하나 숨어 있어요. 어느 질문 카드를 내밀까요?</p>
      <div className="row">{ASK_CHOICES.map((c) => <button key={c} className="btn" onClick={() => setRes(c === t.gap ? 'ok' : 'no')}>{/^\d/.test(c) ? <><i className={`dot d${c[0]}`}>{c[0]}</i>{c.slice(1)}</> : c}</button>)}</div>
      {res === 'no' && <p className="warn" role="status">다른 카드를 내밀어 보세요. 이 말에서 확인되지 않은 것은 무엇일까요?</p>}
      {res === 'ok' && <div className="askcard back" role="status"><small>이렇게 되물어요</small><p>{t.back}</p></div>}
      <div className="row"><button className="btn gold" onClick={() => { setI((i + 1) % TALK.length); setRes(null); }}>다음 말 카드</button></div>
      <p className="tip">상대 말 카드는 지금 네 장입니다. 스물네 장은 준비되는 대로 더합니다.</p>
    </section>
  );
}
