import Link from 'next/link';
import rd from '../../../content/reading.json';

function Para({ t }: { t: string }) {
  const parts = t.split(/(\[\[\d\]\]|<b>.*?<\/b>)/g).filter(Boolean);
  return <p>{parts.map((s, i) => { const m = s.match(/^\[\[(\d)\]\]$/); if (m) return <i key={i} className={`dot d${m[1]}`}>{m[1]}</i>; const b = s.match(/^<b>(.*)<\/b>$/); return b ? <b key={i}>{b[1]}</b> : <span key={i}>{s}</span>; })}</p>;
}
export const metadata = { title: '읽기 자료 · 삼지토크 카드 테이블' };
export default function Read() {
  return (
    <main className="read">
      <Link className="back" href="/">← 로비</Link>
      <header className="readhead"><img src="/img/samjang.jpg" alt="삼장법사" /><div><p className="eyebrow">읽기 자료</p><h1>{rd.title}</h1><p>카드를 꺼내기 전에 읽는 열 편. 한 편은 1분이면 읽습니다.</p></div></header>
      {rd.groups.map((g) => (
        <section key={g.label}>
          <h2>{g.label}<small>{g.sub}</small></h2>
          {g.pieces.map((p) => <article key={p.title} className="paper"><h3>{p.title}</h3>{p.paras.map((t, i) => <Para key={i} t={t} />)}</article>)}
        </section>
      ))}
      <div className="lock"><p>다 읽었나요? 이 글의 문장이 서른네 장 카드에 그대로 들어 있습니다. 섞어서 제자리에 놓아 보세요.</p><Link className="btn gold" href="/table/book">서른네 장 카드로 가기</Link></div>
    </main>
  );
}
