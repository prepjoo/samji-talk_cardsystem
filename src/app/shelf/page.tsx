import Link from 'next/link';
import cat from '../../../content/catalog.json';

type Vol = { grade: string; subject: string; no: number; area: string; title: string; concept: string; deck?: string };
export const metadata = { title: '서가 · 삼지토크 카드 테이블' };
export default function Shelf() {
  const vols = cat as Vol[]; const grades = ['초급', '중급', '고급'];
  return (
    <main className="shelf">
      <Link className="back" href="/">← 로비</Link>
      <h1>서가</h1>
      <p className="lead">삼지토크는 초급·중급·고급 아래 과목별 권으로 넓혀 갑니다. 모두 {vols.length}권이고, 카드가 완성된 권부터 탁자에 올립니다.</p>
      {grades.map((g) => { const list = vols.filter((v) => v.grade === g); const subs = [...new Set(list.map((v) => v.subject))]; return (
        <section key={g}>
          <h2>{g}<small>{list.length}권</small></h2>
          {subs.map((s) => (
            <details key={s} open={list.some((v) => v.subject === s && v.deck)}>
              <summary>{s}<small>{list.filter((v) => v.subject === s).length}권</small></summary>
              <ul>{list.filter((v) => v.subject === s).map((v) => (
                <li key={v.no} className={v.deck ? 'on' : ''}>
                  <span className="no">{v.no}권</span><span className="ttl"><b>{v.title}</b><small>{v.area}</small></span>
                  {v.deck ? <Link className="btn gold" href={`/table/${v.deck}`}>탁자에서 열기</Link> : <span className="soon">준비 중</span>}
                </li>
              ))}</ul>
            </details>
          ))}
        </section>
      ); })}
    </main>
  );
}
